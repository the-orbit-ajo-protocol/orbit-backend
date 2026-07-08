-- Orbit registry: mirrors the factory's on-chain registry so reads don't
-- need an RPC round-trip for listing/browsing. Source of truth is always
-- the chain; this is a cache populated by the indexer's "created" events.
CREATE TABLE IF NOT EXISTS orbits (
  address TEXT PRIMARY KEY,
  factory_id TEXT NOT NULL,
  creator TEXT,
  token TEXT,
  name TEXT,
  contribution_amount NUMERIC,
  frequency TEXT,
  payout_order TEXT,
  stake_bps INTEGER,
  total_rounds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Every contract event observed for the factory + every known orbit
-- address. `event_id` is the id Soroban RPC assigns
-- ("<ledger>-<index>"), globally unique, so re-polling overlapping ranges
-- is naturally idempotent via ON CONFLICT DO NOTHING.
CREATE TABLE IF NOT EXISTS events (
  event_id TEXT PRIMARY KEY,
  contract_address TEXT NOT NULL,
  event_type TEXT NOT NULL,
  ledger BIGINT NOT NULL,
  ledger_closed_at TIMESTAMPTZ,
  tx_hash TEXT,
  topics JSONB NOT NULL,
  data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_contract_address_idx ON events (contract_address, ledger DESC);

-- Single-row table (enforced by the boolean PK + check) tracking the last
-- ledger the poller has fully processed, so restarts resume instead of
-- re-scanning from the RPC's retention horizon.
CREATE TABLE IF NOT EXISTS indexer_cursor (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  last_ledger BIGINT NOT NULL
);
