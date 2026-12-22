/**
 * The protocol state machine, derived from chain data on the client:
 *
 *   ACTIVE -> WARNING -> PENDING -> EXECUTING -> COMPLETED
 *      ^________________________________|  (proof of life inside the grace window)
 *
 * ACTIVE     heartbeat is fresh
 * WARNING    70% of the threshold has passed (guardians may vote once it is 100%)
 * PENDING    at least one guardian voted, majority not reached yet
 * EXECUTING  death declared, beneficiaries are vesting and claiming
 * COMPLETED  every beneficiary has claimed their full entitlement
 */
import { PROTOCOL } from '@/config/network';
import type { Beneficiary, Protocol, VoteStatus } from './types';

export type Phase = 'active' | 'warning' | 'pending' | 'executing' | 'completed';

export interface Reading {
  phase: Phase;
  /** ledgers since the last heartbeat */
  elapsed: number;
  /** ledgers until guardians may vote (0 once passed) */
  remaining: number;
  /** elapsed / threshold, clamped to 0..1 */
  ratio: number;
  /** threshold passed and death not yet declared */
  votingOpen: boolean;
  /** ledgers left to revive (only while executing) */
  graceLeft: number;
  /** step on the heat ramp, 0 (cold) to 6 (white heat) */
  heat: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

export const PHASE_LABEL: Record<Phase, string> = {
  active: 'Active',
  warning: 'Warning',
  pending: 'Pending',
  executing: 'Executing',
  completed: 'Completed',
};

export function entitlement(p: Protocol, b: Beneficiary): bigint {
  return (p.initialVaultBalance * BigInt(b.allocationBps)) / 10_000n;
}

export function derive(
  p: Protocol,
  currentLedger: number,
  votes: VoteStatus = { voters: [], required: 1 },
  beneficiaries: Beneficiary[] = [],
): Reading {
  const threshold = Math.max(1, p.inactivityThresholdLedgers);
  const elapsed = Math.max(0, currentLedger - p.lastHeartbeatLedger);
  const ratio = Math.min(1, elapsed / threshold);
  const remaining = Math.max(0, threshold - elapsed);

  if (p.isDead) {
    const graceLeft = Math.max(0, p.deathDeclarationLedger + PROTOCOL.REVIVE_GRACE_LEDGERS - currentLedger);
    const done = beneficiaries.length > 0 && beneficiaries.every((b) => b.amountClaimed >= entitlement(p, b));
    return done
      ? { phase: 'completed', elapsed, remaining: 0, ratio: 1, votingOpen: false, graceLeft, heat: 0 }
      : { phase: 'executing', elapsed, remaining: 0, ratio: 1, votingOpen: false, graceLeft, heat: 6 };
  }

  // The contract allows a vote only strictly after heartbeat + threshold
  const votingOpen = elapsed > threshold;
  const base = { elapsed, remaining, ratio, votingOpen, graceLeft: 0 };

  if (votes.voters.length > 0) return { ...base, phase: 'pending', heat: 5 };
  if (votingOpen) return { ...base, phase: 'warning', heat: 4 };
  if (ratio >= PROTOCOL.WARNING_RATIO) return { ...base, phase: 'warning', heat: 3 };
  return { ...base, phase: 'active', heat: ratio >= 0.35 ? 2 : 1 };
}
