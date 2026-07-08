import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const config = {
  rpcUrl: process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org",
  horizonUrl: process.env.STELLAR_HORIZON_URL ?? "https://horizon-testnet.stellar.org",
  networkPassphrase:
    process.env.STELLAR_NETWORK_PASSPHRASE ?? "Test SDF Network ; September 2015",
  factoryContractId: required("ORBIT_FACTORY_CONTRACT_ID"),
  databaseUrl: process.env.DATABASE_URL ?? "postgres://orbit:orbit@localhost:5433/orbit",
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
  indexerPollIntervalMs: Number(process.env.INDEXER_POLL_INTERVAL_MS ?? 5000),
  sep24FaucetSecretKey: process.env.SEP24_FAUCET_SECRET_KEY ?? "",
};
