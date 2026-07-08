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




export const Errors = {
  1: {message:"AlreadyInitialized"},
  2: {message:"NotAdmin"},
  3: {message:"NotPending"},
  4: {message:"NotActive"},
  5: {message:"GroupFull"},
  6: {message:"RotationIndexTaken"},
  7: {message:"RotationIndexOutOfRange"},
  8: {message:"IncompleteRotation"},
  9: {message:"MemberNotFound"},
  10: {message:"MemberNotActive"},
  11: {message:"AlreadyContributed"},
  12: {message:"NotEligibleForPayout"},
  13: {message:"AlreadyVoted"},
  14: {message:"VoterIneligible"},
  15: {message:"DisputeNotFound"},
  16: {message:"DisputeAlreadyResolved"},
  17: {message:"NotYetOverdue"},
  18: {message:"AlreadyMember"},
  19: {message:"InvalidBid"},
  20: {message:"NotAuctionOrder"},
  21: {message:"BiddingClosed"},
  22: {message:"StakeNotDue"}
}


export interface State {
  current_round: u32;
  last_payout_amount: i128;
  last_payout_recipient: Option<string>;
  live_pot_balance: i128;
  member_count: u32;
  round_start_time: u64;
  status: OrbitStatus;
}


export interface Config {
  admin: string;
  contribution_amount: i128;
  frequency: Frequency;
  grace_period_secs: u64;
  name: string;
  payout_order: PayoutOrder;
  stake_bps: u32;
  token: string;
  total_rounds: u32;
}

export type DataKey = {tag: "Config", values: void} | {tag: "State", values: void} | {tag: "Members", values: void} | {tag: "MemberInfo", values: readonly [string]} | {tag: "Contributed", values: readonly [u32, string]} | {tag: "RoundRecipient", values: readonly [u32]} | {tag: "Bid", values: readonly [u32, string]} | {tag: "Dispute", values: readonly [u32]} | {tag: "NextDisputeId", values: void};


export interface Dispute {
  approved: boolean;
  defaulter: string;
  id: u32;
  no_votes: u32;
  opened_at: u64;
  proposer: string;
  resolved: boolean;
  round: u32;
  voted: Array<string>;
  yes_votes: u32;
}

export type Frequency = {tag: "Daily", values: void} | {tag: "Weekly", values: void} | {tag: "Monthly", values: void};


export interface MemberInfo {
  completed_cycles: u32;
  has_received_payout: boolean;
  locked_stake: i128;
  rotation_index: u32;
  status: MemberStatus;
}

export enum OrbitStatus {
  Pending = 0,
  Active = 1,
  Completed = 2,
}

export type PayoutOrder = {tag: "Fixed", values: void} | {tag: "Random", values: void} | {tag: "Auction", values: void};

export enum MemberStatus {
  Invited = 0,
  Active = 1,
  Defaulted = 2,
}

export interface Client {
  /**
   * Construct and simulate a activate transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Admin-only: flips the group live once every rotation slot is filled
   * and every member has posted their stake.
   */
  activate: (options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_state transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_state: (options?: MethodOptions) => Promise<AssembledTransaction<State>>

  /**
   * Construct and simulate a place_bid transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * `PayoutOrder::Auction` only. A member signals the smallest payout
   * they're willing to accept this round; lowest bidder wins the slot.
   * Simplification: the winner still receives the *full* pot (matching
   * Fixed/Random custody invariants) — the bid only decides priority, not
   * a discounted payout with rebate redistribution. That richer auction
   * economics is a separate feature, not implemented here.
   */
  place_bid: ({member, bid_amount}: {member: string, bid_amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a add_member transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Admin-only: seat a member at a fixed rotation slot while the group is
   * still `Pending`. `rotation_index` only matters for `PayoutOrder::Fixed`
   * but every member is assigned one as a stable join-order identity.
   */
  add_member: ({member, rotation_index}: {member: string, rotation_index: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a contribute transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Member contributes this round's quota. When every active member has
   * contributed for the round, the round is auto-settled in the same
   * transaction (no separate claim step), which avoids the
   * payout-eligibility gaps this logic replaces from the frontend
   * simulation.
   */
  contribute: ({member}: {member: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_config transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_config: (options?: MethodOptions) => Promise<AssembledTransaction<Config>>

  /**
   * Construct and simulate a initialize transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Creates a new ROSCA group. Called once by the deployer (typically the
   * orbit-factory contract) immediately after WASM instantiation.
   */
  initialize: ({admin, token, name, contribution_amount, frequency, payout_order, stake_bps, total_rounds, grace_period_secs}: {admin: string, token: string, name: string, contribution_amount: i128, frequency: Frequency, payout_order: PayoutOrder, stake_bps: u32, total_rounds: u32, grace_period_secs: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a lock_stake transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Member-authorized: posts the collateral stake required to move from
   * `Invited` to `Active`. Must happen while the group is still `Pending`
   * — collecting stake upfront (rather than on a member's first
   * contribution) ensures a member who defaults on round 1 without ever
   * contributing still has something on the line to slash.
   */
  lock_stake: ({member}: {member: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a vote_slash transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Active members (not the defaulter) vote once each. Once every
   * eligible member has voted the dispute auto-resolves in this call.
   */
  vote_slash: ({voter, dispute_id, approve}: {voter: string, dispute_id: u32, approve: boolean}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_dispute transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_dispute: ({dispute_id}: {dispute_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Option<Dispute>>>

  /**
   * Construct and simulate a get_members transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_members: (options?: MethodOptions) => Promise<AssembledTransaction<Array<string>>>

  /**
   * Construct and simulate a get_member_info transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_member_info: ({member}: {member: string}, options?: MethodOptions) => Promise<AssembledTransaction<Option<MemberInfo>>>

  /**
   * Construct and simulate a has_contributed transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  has_contributed: ({round, member}: {round: u32, member: string}, options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a propose_dispute transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Any active member (excluding the defaulter) may open a dispute once
   * the round's grace period has elapsed without a contribution from
   * `defaulter`.
   */
  propose_dispute: ({proposer, defaulter}: {proposer: string, defaulter: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<u32>>>

  /**
   * Construct and simulate a finalize_dispute transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Anyone may force a resolution once the grace period has re-elapsed
   * since the dispute opened, so a dispute can't be stuck forever if a
   * member refuses to vote.
   */
  finalize_dispute: ({dispute_id}: {dispute_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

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
      new ContractSpec([ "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",
        "AAAAAQAAAAAAAAAAAAAACk1lbWJlckluZm8AAAAAAAUAAAAAAAAAEGNvbXBsZXRlZF9jeWNsZXMAAAAEAAAAAAAAABNoYXNfcmVjZWl2ZWRfcGF5b3V0AAAAAAEAAAAAAAAADGxvY2tlZF9zdGFrZQAAAAsAAAAAAAAADnJvdGF0aW9uX2luZGV4AAAAAAAEAAAAAAAAAAZzdGF0dXMAAAAAB9AAAAAMTWVtYmVyU3RhdHVz",
        "AAAAAwAAAAAAAAAAAAAAC09yYml0U3RhdHVzAAAAAAMAAAAAAAAAB1BlbmRpbmcAAAAAAAAAAAAAAAAGQWN0aXZlAAAAAAABAAAAAAAAAAlDb21wbGV0ZWQAAAAAAAAC",
        "AAAAAgAAAAAAAAAAAAAAC1BheW91dE9yZGVyAAAAAAMAAAAAAAAAAAAAAAVGaXhlZAAAAAAAAAAAAAAAAAAABlJhbmRvbQAAAAAAAAAAAAAAAAAHQXVjdGlvbgA=",
        "AAAAAwAAAAAAAAAAAAAADE1lbWJlclN0YXR1cwAAAAMAAACIU2VhdGVkIGJ5IHRoZSBhZG1pbiBidXQgaGFzbid0IHBvc3RlZCBjb2xsYXRlcmFsIHlldCAob25seSByZWFjaGFibGUKd2hlbiBgc3Rha2VfYnBzID4gMGApOyBjYW4ndCBjb250cmlidXRlIG9yIHZvdGUgdW50aWwgYGxvY2tfc3Rha2VgLgAAAAdJbnZpdGVkAAAAAAAAAAAAAAAABkFjdGl2ZQAAAAAAAQAAAAAAAAAJRGVmYXVsdGVkAAAAAAAAAg==",
        "AAAAAAAAAGxBZG1pbi1vbmx5OiBmbGlwcyB0aGUgZ3JvdXAgbGl2ZSBvbmNlIGV2ZXJ5IHJvdGF0aW9uIHNsb3QgaXMgZmlsbGVkCmFuZCBldmVyeSBtZW1iZXIgaGFzIHBvc3RlZCB0aGVpciBzdGFrZS4AAAAIYWN0aXZhdGUAAAAAAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAAAAAAAJZ2V0X3N0YXRlAAAAAAAAAAAAAAEAAAfQAAAABVN0YXRlAAAA",
        "AAAAAAAAAYpgUGF5b3V0T3JkZXI6OkF1Y3Rpb25gIG9ubHkuIEEgbWVtYmVyIHNpZ25hbHMgdGhlIHNtYWxsZXN0IHBheW91dAp0aGV5J3JlIHdpbGxpbmcgdG8gYWNjZXB0IHRoaXMgcm91bmQ7IGxvd2VzdCBiaWRkZXIgd2lucyB0aGUgc2xvdC4KU2ltcGxpZmljYXRpb246IHRoZSB3aW5uZXIgc3RpbGwgcmVjZWl2ZXMgdGhlICpmdWxsKiBwb3QgKG1hdGNoaW5nCkZpeGVkL1JhbmRvbSBjdXN0b2R5IGludmFyaWFudHMpIOKAlCB0aGUgYmlkIG9ubHkgZGVjaWRlcyBwcmlvcml0eSwgbm90CmEgZGlzY291bnRlZCBwYXlvdXQgd2l0aCByZWJhdGUgcmVkaXN0cmlidXRpb24uIFRoYXQgcmljaGVyIGF1Y3Rpb24KZWNvbm9taWNzIGlzIGEgc2VwYXJhdGUgZmVhdHVyZSwgbm90IGltcGxlbWVudGVkIGhlcmUuAAAAAAAJcGxhY2VfYmlkAAAAAAAAAgAAAAAAAAAGbWVtYmVyAAAAAAATAAAAAAAAAApiaWRfYW1vdW50AAAAAAALAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAM9BZG1pbi1vbmx5OiBzZWF0IGEgbWVtYmVyIGF0IGEgZml4ZWQgcm90YXRpb24gc2xvdCB3aGlsZSB0aGUgZ3JvdXAgaXMKc3RpbGwgYFBlbmRpbmdgLiBgcm90YXRpb25faW5kZXhgIG9ubHkgbWF0dGVycyBmb3IgYFBheW91dE9yZGVyOjpGaXhlZGAKYnV0IGV2ZXJ5IG1lbWJlciBpcyBhc3NpZ25lZCBvbmUgYXMgYSBzdGFibGUgam9pbi1vcmRlciBpZGVudGl0eS4AAAAACmFkZF9tZW1iZXIAAAAAAAIAAAAAAAAABm1lbWJlcgAAAAAAEwAAAAAAAAAOcm90YXRpb25faW5kZXgAAAAAAAQAAAABAAAD6QAAAAIAAAAD",
        "AAAAAAAAAQVNZW1iZXIgY29udHJpYnV0ZXMgdGhpcyByb3VuZCdzIHF1b3RhLiBXaGVuIGV2ZXJ5IGFjdGl2ZSBtZW1iZXIgaGFzCmNvbnRyaWJ1dGVkIGZvciB0aGUgcm91bmQsIHRoZSByb3VuZCBpcyBhdXRvLXNldHRsZWQgaW4gdGhlIHNhbWUKdHJhbnNhY3Rpb24gKG5vIHNlcGFyYXRlIGNsYWltIHN0ZXApLCB3aGljaCBhdm9pZHMgdGhlCnBheW91dC1lbGlnaWJpbGl0eSBnYXBzIHRoaXMgbG9naWMgcmVwbGFjZXMgZnJvbSB0aGUgZnJvbnRlbmQKc2ltdWxhdGlvbi4AAAAAAAAKY29udHJpYnV0ZQAAAAAAAQAAAAAAAAAGbWVtYmVyAAAAAAATAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAAAAAAAKZ2V0X2NvbmZpZwAAAAAAAAAAAAEAAAfQAAAABkNvbmZpZwAA",
        "AAAAAAAAAINDcmVhdGVzIGEgbmV3IFJPU0NBIGdyb3VwLiBDYWxsZWQgb25jZSBieSB0aGUgZGVwbG95ZXIgKHR5cGljYWxseSB0aGUKb3JiaXQtZmFjdG9yeSBjb250cmFjdCkgaW1tZWRpYXRlbHkgYWZ0ZXIgV0FTTSBpbnN0YW50aWF0aW9uLgAAAAAKaW5pdGlhbGl6ZQAAAAAACQAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAAAAAAV0b2tlbgAAAAAAABMAAAAAAAAABG5hbWUAAAAQAAAAAAAAABNjb250cmlidXRpb25fYW1vdW50AAAAAAsAAAAAAAAACWZyZXF1ZW5jeQAAAAAAB9AAAAAJRnJlcXVlbmN5AAAAAAAAAAAAAAxwYXlvdXRfb3JkZXIAAAfQAAAAC1BheW91dE9yZGVyAAAAAAAAAAAJc3Rha2VfYnBzAAAAAAAABAAAAAAAAAAMdG90YWxfcm91bmRzAAAABAAAAAAAAAARZ3JhY2VfcGVyaW9kX3NlY3MAAAAAAAAGAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAUJNZW1iZXItYXV0aG9yaXplZDogcG9zdHMgdGhlIGNvbGxhdGVyYWwgc3Rha2UgcmVxdWlyZWQgdG8gbW92ZSBmcm9tCmBJbnZpdGVkYCB0byBgQWN0aXZlYC4gTXVzdCBoYXBwZW4gd2hpbGUgdGhlIGdyb3VwIGlzIHN0aWxsIGBQZW5kaW5nYArigJQgY29sbGVjdGluZyBzdGFrZSB1cGZyb250IChyYXRoZXIgdGhhbiBvbiBhIG1lbWJlcidzIGZpcnN0CmNvbnRyaWJ1dGlvbikgZW5zdXJlcyBhIG1lbWJlciB3aG8gZGVmYXVsdHMgb24gcm91bmQgMSB3aXRob3V0IGV2ZXIKY29udHJpYnV0aW5nIHN0aWxsIGhhcyBzb21ldGhpbmcgb24gdGhlIGxpbmUgdG8gc2xhc2guAAAAAAAKbG9ja19zdGFrZQAAAAAAAQAAAAAAAAAGbWVtYmVyAAAAAAATAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAH9BY3RpdmUgbWVtYmVycyAobm90IHRoZSBkZWZhdWx0ZXIpIHZvdGUgb25jZSBlYWNoLiBPbmNlIGV2ZXJ5CmVsaWdpYmxlIG1lbWJlciBoYXMgdm90ZWQgdGhlIGRpc3B1dGUgYXV0by1yZXNvbHZlcyBpbiB0aGlzIGNhbGwuAAAAAAp2b3RlX3NsYXNoAAAAAAADAAAAAAAAAAV2b3RlcgAAAAAAABMAAAAAAAAACmRpc3B1dGVfaWQAAAAAAAQAAAAAAAAAB2FwcHJvdmUAAAAAAQAAAAEAAAPpAAAAAgAAAAM=",
        "AAAAAAAAAAAAAAALZ2V0X2Rpc3B1dGUAAAAAAQAAAAAAAAAKZGlzcHV0ZV9pZAAAAAAABAAAAAEAAAPoAAAH0AAAAAdEaXNwdXRlAA==",
        "AAAAAAAAAAAAAAALZ2V0X21lbWJlcnMAAAAAAAAAAAEAAAPqAAAAEw==",
        "AAAAAAAAAAAAAAAPZ2V0X21lbWJlcl9pbmZvAAAAAAEAAAAAAAAABm1lbWJlcgAAAAAAEwAAAAEAAAPoAAAH0AAAAApNZW1iZXJJbmZvAAA=",
        "AAAAAAAAAAAAAAAPaGFzX2NvbnRyaWJ1dGVkAAAAAAIAAAAAAAAABXJvdW5kAAAAAAAABAAAAAAAAAAGbWVtYmVyAAAAAAATAAAAAQAAAAE=",
        "AAAAAAAAAJFBbnkgYWN0aXZlIG1lbWJlciAoZXhjbHVkaW5nIHRoZSBkZWZhdWx0ZXIpIG1heSBvcGVuIGEgZGlzcHV0ZSBvbmNlCnRoZSByb3VuZCdzIGdyYWNlIHBlcmlvZCBoYXMgZWxhcHNlZCB3aXRob3V0IGEgY29udHJpYnV0aW9uIGZyb20KYGRlZmF1bHRlcmAuAAAAAAAAD3Byb3Bvc2VfZGlzcHV0ZQAAAAACAAAAAAAAAAhwcm9wb3NlcgAAABMAAAAAAAAACWRlZmF1bHRlcgAAAAAAABMAAAABAAAD6QAAAAQAAAAD",
        "AAAAAAAAAJ1BbnlvbmUgbWF5IGZvcmNlIGEgcmVzb2x1dGlvbiBvbmNlIHRoZSBncmFjZSBwZXJpb2QgaGFzIHJlLWVsYXBzZWQKc2luY2UgdGhlIGRpc3B1dGUgb3BlbmVkLCBzbyBhIGRpc3B1dGUgY2FuJ3QgYmUgc3R1Y2sgZm9yZXZlciBpZiBhCm1lbWJlciByZWZ1c2VzIHRvIHZvdGUuAAAAAAAAEGZpbmFsaXplX2Rpc3B1dGUAAAABAAAAAAAAAApkaXNwdXRlX2lkAAAAAAAEAAAAAQAAA+kAAAACAAAAAw==" ]),
      options
    )
  }
  public readonly fromJSON = {
    activate: this.txFromJSON<Result<void>>,
        get_state: this.txFromJSON<State>,
        place_bid: this.txFromJSON<Result<void>>,
        add_member: this.txFromJSON<Result<void>>,
        contribute: this.txFromJSON<Result<void>>,
        get_config: this.txFromJSON<Config>,
        initialize: this.txFromJSON<Result<void>>,
        lock_stake: this.txFromJSON<Result<void>>,
        vote_slash: this.txFromJSON<Result<void>>,
        get_dispute: this.txFromJSON<Option<Dispute>>,
        get_members: this.txFromJSON<Array<string>>,
        get_member_info: this.txFromJSON<Option<MemberInfo>>,
        has_contributed: this.txFromJSON<boolean>,
        propose_dispute: this.txFromJSON<Result<u32>>,
        finalize_dispute: this.txFromJSON<Result<void>>
  }
}