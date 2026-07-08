import * as OrbitFactory from "orbit-factory-client";
import * as OrbitContract from "orbit-contract-client";
import { rpc as rpcModule } from "@stellar/stellar-sdk";
import { config } from "../config.js";

// Importing `rpc.Server` via the generated bindings packages' re-export
// (itself re-exported from the `@stellar/stellar-sdk/rpc` subpath) resolves
// to a module instance whose fetch client is broken (`fetch failed` on
// every request, even getLatestLedger, with no useful cause). Importing
// directly from the top-level `@stellar/stellar-sdk` package works fine —
// used here for anything that needs a standalone RPC connection outside of
// a generated Client (the indexer poller, the SEP-24 faucet payment).
export const rpc = new rpcModule.Server(config.rpcUrl);

export function factoryClient(publicKey?: string): OrbitFactory.Client {
  return new OrbitFactory.Client({
    contractId: config.factoryContractId,
    networkPassphrase: config.networkPassphrase,
    rpcUrl: config.rpcUrl,
    publicKey,
  });
}

export function orbitClient(contractId: string, publicKey?: string): OrbitContract.Client {
  return new OrbitContract.Client({
    contractId,
    networkPassphrase: config.networkPassphrase,
    rpcUrl: config.rpcUrl,
    publicKey,
  });
}

export { OrbitFactory, OrbitContract };
