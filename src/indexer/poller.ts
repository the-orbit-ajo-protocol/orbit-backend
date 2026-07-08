import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { config } from "../config.js";
import { pool } from "../db/pool.js";
import { rpc } from "../stellar/clients.js";
import { broadcast } from "../ws/hub.js";

function decode(value: unknown): unknown {
  if (value instanceof xdr.ScVal) return scValToNative(value);
  return value;
}

async function getCursor(): Promise<number> {
  const { rows } = await pool.query<{ last_ledger: string }>(
    "SELECT last_ledger FROM indexer_cursor WHERE id = true"
  );
  if (rows.length > 0) return Number(rows[0].last_ledger);

  const latest = await rpc.getLatestLedger();
  // Soroban RPC only retains a limited event window; start near the tip
  // rather than failing on a too-old startLedger for a fresh database.
  const startLedger = Math.max(latest.sequence - 100, 1);
  await pool.query(
    "INSERT INTO indexer_cursor (id, last_ledger) VALUES (true, $1) ON CONFLICT (id) DO NOTHING",
    [startLedger]
  );
  return startLedger;
}

async function setCursor(ledger: number) {
  await pool.query(
    "INSERT INTO indexer_cursor (id, last_ledger) VALUES (true, $1) ON CONFLICT (id) DO UPDATE SET last_ledger = EXCLUDED.last_ledger",
    [ledger]
  );
}

async function knownOrbitAddresses(): Promise<string[]> {
  const { rows } = await pool.query<{ address: string }>("SELECT address FROM orbits");
  return rows.map((r) => r.address);
}

async function upsertOrbitFromCreatedEvent(orbitAddress: string, creator: string) {
  try {
    const { OrbitContract } = await import("../stellar/clients.js");
    const client = new OrbitContract.Client({
      contractId: orbitAddress,
      networkPassphrase: config.networkPassphrase,
      rpcUrl: config.rpcUrl,
    });
    const tx = await client.get_config();
    const cfg = tx.result;
    await pool.query(
      `INSERT INTO orbits
        (address, factory_id, creator, token, name, contribution_amount, frequency, payout_order, stake_bps, total_rounds)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (address) DO NOTHING`,
      [
        orbitAddress,
        config.factoryContractId,
        creator,
        cfg.token,
        cfg.name,
        cfg.contribution_amount.toString(),
        cfg.frequency.tag,
        cfg.payout_order.tag,
        cfg.stake_bps,
        cfg.total_rounds,
      ]
    );
  } catch (err) {
    console.error(`Failed to fetch config for new orbit ${orbitAddress}:`, err);
  }
}

async function pollOnce() {
  const startLedger = await getCursor();
  const latest = await rpc.getLatestLedger();
  if (latest.sequence <= startLedger) return;

  const contractIds = [config.factoryContractId, ...(await knownOrbitAddresses())];

  const response = await rpc.getEvents({
    startLedger,
    filters: [{ type: "contract", contractIds }],
    limit: 200,
  });

  for (const event of response.events) {
    const topics = event.topic.map(decode);
    const data = decode(event.value);
    const eventType = typeof topics[0] === "string" ? topics[0] : "unknown";

    const { rowCount } = await pool.query(
      `INSERT INTO events (event_id, contract_address, event_type, ledger, ledger_closed_at, tx_hash, topics, data)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (event_id) DO NOTHING`,
      [
        event.id,
        event.contractId?.toString() ?? "",
        eventType,
        event.ledger,
        event.ledgerClosedAt,
        event.txHash,
        JSON.stringify(topics),
        JSON.stringify(data),
      ]
    );

    if (rowCount && rowCount > 0) {
      broadcast({ type: "event", event: { eventType, contractAddress: event.contractId?.toString(), topics, data, ledger: event.ledger } });

      // A new orbit was deployed via the factory — start tracking it too.
      if (eventType === "created" && event.contractId?.toString() === config.factoryContractId) {
        const [, orbitAddress] = data as [unknown, string];
        const creator = topics[1] as string;
        await upsertOrbitFromCreatedEvent(orbitAddress, creator);
      }
    }
  }

  await setCursor(response.latestLedger);
}

export function startIndexer() {
  const tick = () => {
    pollOnce().catch((err) => console.error("Indexer poll failed:", err));
  };
  tick();
  return setInterval(tick, config.indexerPollIntervalMs);
}
