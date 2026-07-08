import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CA5BMLNRG6OU7U6ZVPO4MUDHG5EHAGGMV3QTGQL4NS2IW35RKITLFLZK",
  }
} as const

export const Errors = {
  1: {message:"AlreadyInitialized"},
  2: {message:"NotAdmin"},
  3: {message:"WasmHashNotSet"}
}

export type DataKey = {tag: "Admin", values: void} | {tag: "WasmHash", values: void} | {tag: "NextId", values: void} | {tag: "Orbit", values: readonly [u32]} | {tag: "AllOrbits", values: void};

export type Frequency = {tag: "Daily", values: void} | {tag: "Weekly", values: void} | {tag: "Monthly", values: void};

export type PayoutOrder = {tag: "Fixed", values: void} | {tag: "Random", values: void} | {tag: "Auction", values: void};

export interface Client {
  /**
   * Construct and simulate a get_orbit transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_orbit: ({orbit_id}: {orbit_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Option<string>>>

  /**
   * Construct and simulate a initialize transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  initialize: ({admin}: {admin: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a orbit_count transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  orbit_count: (options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a create_orbit transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Deploys a fresh orbit-contract instance for `creator` and initializes
   * it in the same transaction. Each orbit gets its own contract address,
   * deterministically derived from this factory's address plus a
   * monotonically increasing id (used as the deploy salt) so addresses
   * never collide.
   */
  create_orbit: ({creator, token, name, contribution_amount, frequency, payout_order, stake_bps, total_rounds, grace_period_secs}: {creator: string, token: string, name: string, contribution_amount: i128, frequency: Frequency, payout_order: PayoutOrder, stake_bps: u32, total_rounds: u32, grace_period_secs: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<string>>>

  /**
   * Construct and simulate a set_wasm_hash transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Admin-only: registers the WASM hash of the orbit-contract build that
   * `create_orbit` should instantiate. Must be uploaded to the network
   * separately first (`stellar contract upload`).
   */
  set_wasm_hash: ({wasm_hash}: {wasm_hash: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_all_orbits transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_all_orbits: (options?: MethodOptions) => Promise<AssembledTransaction<Array<string>>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAAwAAAAAAAAASQWxyZWFkeUluaXRpYWxpemVkAAAAAAABAAAAAAAAAAhOb3RBZG1pbgAAAAIAAAAAAAAADldhc21IYXNoTm90U2V0AAAAAAAD",
        "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAABQAAAAAAAAAAAAAABUFkbWluAAAAAAAAAAAAAAAAAAAIV2FzbUhhc2gAAAAAAAAAAAAAAAZOZXh0SWQAAAAAAAEAAAAAAAAABU9yYml0AAAAAAAAAQAAAAQAAAAAAAAAAAAAAAlBbGxPcmJpdHMAAAA=",
        "AAAAAgAAAAAAAAAAAAAACUZyZXF1ZW5jeQAAAAAAAAMAAAAAAAAAAAAAAAVEYWlseQAAAAAAAAAAAAAAAAAABldlZWtseQAAAAAAAAAAAAAAAAAHTW9udGhseQA=",
        "AAAAAgAAAAAAAAAAAAAAC1BheW91dE9yZGVyAAAAAAMAAAAAAAAAAAAAAAVGaXhlZAAAAAAAAAAAAAAAAAAABlJhbmRvbQAAAAAAAAAAAAAAAAAHQXVjdGlvbgA=",
        "AAAAAAAAAAAAAAAJZ2V0X29yYml0AAAAAAAAAQAAAAAAAAAIb3JiaXRfaWQAAAAEAAAAAQAAA+gAAAAT",
        "AAAAAAAAAAAAAAAKaW5pdGlhbGl6ZQAAAAAAAQAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAAAAAAALb3JiaXRfY291bnQAAAAAAAAAAAEAAAAE",
        "AAAAAAAAARpEZXBsb3lzIGEgZnJlc2ggb3JiaXQtY29udHJhY3QgaW5zdGFuY2UgZm9yIGBjcmVhdG9yYCBhbmQgaW5pdGlhbGl6ZXMKaXQgaW4gdGhlIHNhbWUgdHJhbnNhY3Rpb24uIEVhY2ggb3JiaXQgZ2V0cyBpdHMgb3duIGNvbnRyYWN0IGFkZHJlc3MsCmRldGVybWluaXN0aWNhbGx5IGRlcml2ZWQgZnJvbSB0aGlzIGZhY3RvcnkncyBhZGRyZXNzIHBsdXMgYQptb25vdG9uaWNhbGx5IGluY3JlYXNpbmcgaWQgKHVzZWQgYXMgdGhlIGRlcGxveSBzYWx0KSBzbyBhZGRyZXNzZXMKbmV2ZXIgY29sbGlkZS4AAAAAAAxjcmVhdGVfb3JiaXQAAAAJAAAAAAAAAAdjcmVhdG9yAAAAABMAAAAAAAAABXRva2VuAAAAAAAAEwAAAAAAAAAEbmFtZQAAABAAAAAAAAAAE2NvbnRyaWJ1dGlvbl9hbW91bnQAAAAACwAAAAAAAAAJZnJlcXVlbmN5AAAAAAAH0AAAAAlGcmVxdWVuY3kAAAAAAAAAAAAADHBheW91dF9vcmRlcgAAB9AAAAALUGF5b3V0T3JkZXIAAAAAAAAAAAlzdGFrZV9icHMAAAAAAAAEAAAAAAAAAAx0b3RhbF9yb3VuZHMAAAAEAAAAAAAAABFncmFjZV9wZXJpb2Rfc2VjcwAAAAAAAAYAAAABAAAD6QAAABMAAAAD",
        "AAAAAAAAALVBZG1pbi1vbmx5OiByZWdpc3RlcnMgdGhlIFdBU00gaGFzaCBvZiB0aGUgb3JiaXQtY29udHJhY3QgYnVpbGQgdGhhdApgY3JlYXRlX29yYml0YCBzaG91bGQgaW5zdGFudGlhdGUuIE11c3QgYmUgdXBsb2FkZWQgdG8gdGhlIG5ldHdvcmsKc2VwYXJhdGVseSBmaXJzdCAoYHN0ZWxsYXIgY29udHJhY3QgdXBsb2FkYCkuAAAAAAAADXNldF93YXNtX2hhc2gAAAAAAAABAAAAAAAAAAl3YXNtX2hhc2gAAAAAAAPuAAAAIAAAAAEAAAPpAAAAAgAAAAM=",
        "AAAAAAAAAAAAAAAOZ2V0X2FsbF9vcmJpdHMAAAAAAAAAAAABAAAD6gAAABM=" ]),
      options
    )
  }
  public readonly fromJSON = {
    get_orbit: this.txFromJSON<Option<string>>,
        initialize: this.txFromJSON<Result<void>>,
        orbit_count: this.txFromJSON<u32>,
        create_orbit: this.txFromJSON<Result<string>>,
        set_wasm_hash: this.txFromJSON<Result<void>>,
        get_all_orbits: this.txFromJSON<Array<string>>
  }
}