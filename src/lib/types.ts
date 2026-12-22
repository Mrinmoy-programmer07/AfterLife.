/** TypeScript mirrors of the contract's types (contracts/afterlife/src/types.rs). */

export type VestingType = 'Linear' | 'Cliff';

export interface Protocol {
  isRegistered: boolean;
  lastHeartbeatLedger: number;
  inactivityThresholdLedgers: number;
  isDead: boolean;
  /** stroops */
  initialVaultBalance: bigint;
  vestingStartLedger: number;
  totalAllocationBps: number;
  deathDeclarationLedger: number;
}

export interface Guardian {
  name: string;
  wallet: string;
  isFixed: boolean;
}

export interface Beneficiary {
  name: string;
  wallet: string;
  allocationBps: number;
  /** stroops, fee included */
  amountClaimed: bigint;
  vestingType: VestingType;
  vestingDurationLedgers: number;
}

export interface ClaimInfo {
  claimable: bigint;
  totalEntitlement: bigint;
  alreadyClaimed: bigint;
  vestedAmount: bigint;
}

export interface VoteStatus {
  voters: string[];
  required: number;
}

export interface ReviveStatus {
  canRevive: boolean;
  ledgersLeft: number;
}

export interface ProtocolEvent {
  id: string;
  kind: string;
  ledger: number;
  closedAt: string;
  txHash: string;
  /** decoded event value (amount, ledger or address) */
  value: unknown;
}
