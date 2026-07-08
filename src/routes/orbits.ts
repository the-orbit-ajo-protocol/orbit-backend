import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { orbitClient } from "../stellar/clients.js";

export const orbitsRouter = Router();

const ORBIT_METHODS = new Set([
  "activate",
  "place_bid",
  "add_member",
  "contribute",
  "lock_stake",
  "vote_slash",
  "propose_dispute",
  "finalize_dispute",
]);

orbitsRouter.get("/", async (_req, res) => {
  const { rows } = await pool.query(
    "SELECT * FROM orbits ORDER BY created_at DESC"
  );
  res.json(rows);
});

orbitsRouter.get("/:address", async (req, res) => {
  try {
    const client = orbitClient(req.params.address);
    const [configTx, stateTx, membersTx] = await Promise.all([
      client.get_config(),
      client.get_state(),
      client.get_members(),
    ]);
    res.json({
      config: configTx.result,
      state: stateTx.result,
      members: membersTx.result,
    });
  } catch (err) {
    res.status(404).json({ error: `Orbit not found or unreachable: ${(err as Error).message}` });
  }
});

orbitsRouter.get("/:address/members/:member", async (req, res) => {
  const client = orbitClient(req.params.address);
  const tx = await client.get_member_info({ member: req.params.member });
  if (!tx.result) {
    res.status(404).json({ error: "Member not found in this orbit" });
    return;
  }
  res.json(tx.result);
});

orbitsRouter.get("/:address/events", async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50), 200);
  const { rows } = await pool.query(
    "SELECT * FROM events WHERE contract_address = $1 ORDER BY ledger DESC, event_id DESC LIMIT $2",
    [req.params.address, limit]
  );
  res.json(rows);
});

const buildTxSchema = z.object({
  method: z.string(),
  args: z.record(z.string(), z.unknown()).default({}),
  source: z.string(),
});

// Builds and simulates a transaction for any mutating orbit-contract method,
// returning unsigned XDR. The backend never holds member keys — the caller
// signs this with their own wallet and submits via POST /api/tx/submit.
orbitsRouter.post("/:address/tx", async (req, res) => {
  const parsed = buildTxSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { method, args, source } = parsed.data;
  if (!ORBIT_METHODS.has(method)) {
    res.status(400).json({ error: `Unknown or read-only method: ${method}` });
    return;
  }

  try {
    const client = orbitClient(req.params.address, source);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tx = await (client as any)[method](args);
    res.json({ xdr: tx.toXDR() });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});
