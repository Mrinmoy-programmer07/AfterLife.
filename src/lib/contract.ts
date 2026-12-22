/**
 * Typed client for the AfterLife contract: argument encoding, result
 * decoding and readable error messages. One function per contract method.
 */
import { Address, Contract, nativeToScVal, scValToNative, xdr } from '@stellar/stellar-sdk';
import { config } from '@/config/network';
import { ContractError, contractEvents, invoke, simulateRead, type Signer } from './soroban';
import type {
  Beneficiary, ClaimInfo, Guardian, Protocol, ProtocolEvent, ReviveStatus, VestingType, VoteStatus,
} from './types';

const contract = () => new Contract(config.contractId);

// ---------------------------------------------------------------------------
// Encoding
// ---------------------------------------------------------------------------

const addr = (a: string) => new Address(a).toScVal();
const u32 = (n: number) => nativeToScVal(n, { type: 'u32' });
const i128 = (n: bigint) => nativeToScVal(n, { type: 'i128' });
const str = (s: string) => nativeToScVal(s, { type: 'string' });
const bool = (b: boolean) => xdr.ScVal.scvBool(b);
/** Unit enum variants travel as a one-element vector: ["Linear"] */
const vesting = (v: VestingType) => xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(v)]);

// ---------------------------------------------------------------------------
// Decoding
// ---------------------------------------------------------------------------

type Raw = Record<string, unknown>;

function toVesting(raw: unknown): VestingType {
  const tag = Array.isArray(raw) ? raw[0] : raw;
  return tag === 'Linear' ? 'Linear' : 'Cliff';
}

function toProtocol(m: Raw): Protocol {
  return {
    isRegistered: Boolean(m.is_registered),
    lastHeartbeatLedger: Number(m.last_heartbeat_ledger),
    inactivityThresholdLedgers: Number(m.inactivity_threshold_ledgers),
    isDead: Boolean(m.is_dead),
    initialVaultBalance: BigInt(m.initial_vault_balance as bigint ?? 0),
    vestingStartLedger: Number(m.vesting_start_ledger),
    totalAllocationBps: Number(m.total_allocation_bps),
    deathDeclarationLedger: Number(m.death_declaration_ledger),
  };
}

const toGuardian = (m: Raw): Guardian => ({
  name: String(m.name),
  wallet: String(m.wallet),
  isFixed: Boolean(m.is_fixed),
});

const toBeneficiary = (m: Raw): Beneficiary => ({
  name: String(m.name),
  wallet: String(m.wallet),
  allocationBps: Number(m.allocation_bps),
  amountClaimed: BigInt(m.amount_claimed as bigint ?? 0),
  vestingType: toVesting(m.vesting_type),
  vestingDurationLedgers: Number(m.vesting_duration_ledgers),
});

async function read<T>(method: string, args: xdr.ScVal[], decode: (native: any) => T, fallback: T): Promise<T> {
  const val = await simulateRead(contract().call(method, ...args));
  if (!val) return fallback;
  const native = scValToNative(val);
  return native === null || native === undefined ? fallback : decode(native);
}

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

export const views = {
  protocol: (owner: string) =>
    read<Protocol | null>('get_protocol', [addr(owner)], toProtocol, null),
  guardians: (owner: string) =>
    read<Guardian[]>('get_guardians', [addr(owner)], (a: Raw[]) => a.map(toGuardian), []),
  beneficiaries: (owner: string) =>
    read<Beneficiary[]>('get_beneficiaries', [addr(owner)], (a: Raw[]) => a.map(toBeneficiary), []),
  balance: (owner: string) =>
    read<bigint>('get_balance', [addr(owner)], (n) => BigInt(n), 0n),
  claimable: (owner: string, beneficiary: string) =>
    read<ClaimInfo>('get_claimable', [addr(owner), addr(beneficiary)], (m: Raw) => ({
      claimable: BigInt(m.claimable as bigint),
      totalEntitlement: BigInt(m.total_entitlement as bigint),
      alreadyClaimed: BigInt(m.already_claimed as bigint),
      vestedAmount: BigInt(m.vested_amount as bigint),
    }), { claimable: 0n, totalEntitlement: 0n, alreadyClaimed: 0n, vestedAmount: 0n }),
  reviveStatus: (owner: string) =>
    read<ReviveStatus>('get_revive_status', [addr(owner)],
      ([canRevive, left]: [boolean, number]) => ({ canRevive, ledgersLeft: Number(left) }),
      { canRevive: false, ledgersLeft: 0 }),
  /**
   * Guardian vote round. Contracts deployed before the vote existed lack
   * this method; for those a single confirmation declares death.
   */
  voteStatus: async (owner: string, guardianCount: number): Promise<VoteStatus> => {
    try {
      return await read<VoteStatus>('get_vote_status', [addr(owner)],
        (m: Raw) => ({ voters: (m.voters as string[]).map(String), required: Number(m.required) }),
        { voters: [], required: 1 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/non-existent contract function|MissingValue/i.test(msg)) {
        return { voters: [], required: guardianCount > 0 ? 1 : 0 };
      }
      throw err;
    }
  },
};

// ---------------------------------------------------------------------------
// Mutations (each needs the signer's address and the wallet's sign function)
// ---------------------------------------------------------------------------

export interface Caller {
  address: string;
  sign: Signer;
  onStage?: Parameters<typeof invoke>[3];
}

const call = (c: Caller, method: string, ...args: xdr.ScVal[]) =>
  invoke(contract().call(method, ...args), c.address, c.sign, c.onStage);

export const actions = {
  register: (c: Caller, thresholdLedgers: number) =>
    call(c, 'register', addr(c.address), u32(thresholdLedgers)),
  updateThreshold: (c: Caller, thresholdLedgers: number) =>
    call(c, 'update_threshold', addr(c.address), u32(thresholdLedgers)),
  proveLife: (c: Caller) => call(c, 'prove_life', addr(c.address)),
  deposit: (c: Caller, stroops: bigint) => call(c, 'deposit', addr(c.address), i128(stroops)),
  withdraw: (c: Caller, stroops: bigint) => call(c, 'withdraw', addr(c.address), i128(stroops)),
  addGuardian: (c: Caller, name: string, wallet: string) =>
    call(c, 'add_guardian', addr(c.address), str(name), addr(wallet)),
  removeGuardian: (c: Caller, wallet: string) =>
    call(c, 'remove_guardian', addr(c.address), addr(wallet)),
  setGuardianFixed: (c: Caller, wallet: string, fixed: boolean) =>
    call(c, 'set_guardian_fixed', addr(c.address), addr(wallet), bool(fixed)),
  addBeneficiary: (c: Caller, b: { name: string; wallet: string; allocationBps: number; vestingType: VestingType; durationLedgers: number }) =>
    call(c, 'add_beneficiary', addr(c.address), str(b.name), addr(b.wallet), u32(b.allocationBps), vesting(b.vestingType), u32(b.durationLedgers)),
  removeBeneficiary: (c: Caller, wallet: string) =>
    call(c, 'remove_beneficiary', addr(c.address), addr(wallet)),
  confirmInactivity: (c: Caller, owner: string) =>
    call(c, 'confirm_inactivity', addr(c.address), addr(owner)),
  claim: (c: Caller, owner: string) => call(c, 'claim', addr(c.address), addr(owner)),
};

// ---------------------------------------------------------------------------
// Events: the protocol's on-chain log for one owner
// ---------------------------------------------------------------------------

export async function ownerEvents(owner: string): Promise<ProtocolEvent[]> {
  const events = await contractEvents(config.contractId, addr(owner).toXDR('base64'));
  return events.map((e) => ({
    id: e.id,
    kind: String(scValToNative(e.topic[0])),
    ledger: e.ledger,
    closedAt: e.ledgerClosedAt,
    txHash: e.txHash,
    value: scValToNative(e.value),
  }));
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

const MESSAGES: Record<number, string> = {
  1: 'This address has no AfterLife vault.',
  2: 'This wallet already has a vault.',
  3: 'The contract is already set up.',
  4: 'This wallet is not a guardian of that vault.',
  5: 'This wallet is not a beneficiary of that vault.',
  6: 'The owner cannot name their own wallet here.',
  7: 'The owner is still alive: nothing can be claimed yet.',
  8: 'Death has been declared. Only proof of life, inside the grace window, changes this vault now.',
  9: 'Death has already been declared for this vault.',
  10: 'The owner\'s inactivity threshold has not passed yet.',
  11: 'The grace window has closed. The vault can no longer be revived.',
  12: 'Vesting has not started.',
  13: 'That wallet is already a guardian.',
  14: 'A vault can have at most 10 guardians.',
  15: 'That guardian was not found.',
  16: 'That guardian is fixed. Unfix them before removing.',
  17: 'That wallet is already a beneficiary.',
  18: 'A vault can have at most 20 beneficiaries.',
  19: 'That beneficiary was not found.',
  20: 'The allocation must be above zero.',
  21: 'Allocations would add up to more than 100%.',
  22: 'The vesting duration must be above zero.',
  23: 'Enter an amount above zero.',
  24: 'The vault holds less than that.',
  25: 'Nothing has vested since your last claim.',
  26: 'The vault cannot cover this claim.',
  27: 'The threshold is below the minimum of 24 ledgers (about 2 minutes).',
  28: 'You already confirmed inactivity in this round.',
};

/** A sentence for any error thrown by views or actions. */
export function explain(err: unknown): string {
  if (err instanceof ContractError) return MESSAGES[err.code] ?? `The contract refused (code ${err.code}).`;
  const msg = err instanceof Error ? err.message : String(err);
  if (/reject|declin|denied|cancel/i.test(msg)) return 'You declined the request in your wallet.';
  if (/Failed to fetch|NetworkError|timeout/i.test(msg)) return 'Could not reach the Stellar RPC. Check your connection and try again.';
  return msg.length > 220 ? `${msg.slice(0, 220)}…` : msg;
}
