import { describe, expect, it } from 'vitest';
import { derive } from './protocolState';
import type { Beneficiary, Protocol } from './types';

const base: Protocol = {
  isRegistered: true,
  lastHeartbeatLedger: 1_000,
  inactivityThresholdLedgers: 100,
  isDead: false,
  initialVaultBalance: 0n,
  vestingStartLedger: 0,
  totalAllocationBps: 0,
  deathDeclarationLedger: 0,
};

const heir = (claimed: bigint): Beneficiary => ({
  name: 'heir', wallet: 'G', allocationBps: 10_000, amountClaimed: claimed,
  vestingType: 'Linear', vestingDurationLedgers: 10,
});

describe('derive', () => {
  it('is active with a fresh heartbeat', () => {
    const r = derive(base, 1_010);
    expect(r.phase).toBe('active');
    expect(r.remaining).toBe(90);
    expect(r.votingOpen).toBe(false);
  });

  it('warns at 70% and opens voting strictly after the threshold', () => {
    expect(derive(base, 1_070).phase).toBe('warning');
    expect(derive(base, 1_100).votingOpen).toBe(false);
    const r = derive(base, 1_101);
    expect(r.votingOpen).toBe(true);
    expect(r.heat).toBe(4);
  });

  it('is pending once a guardian voted', () => {
    expect(derive(base, 1_200, { voters: ['G1'], required: 2 }).phase).toBe('pending');
  });

  it('is executing after death, with the grace window counting down', () => {
    const dead = { ...base, isDead: true, deathDeclarationLedger: 2_000, vestingStartLedger: 2_000, initialVaultBalance: 100n };
    const r = derive(dead, 2_030, undefined, [heir(0n)]);
    expect(r.phase).toBe('executing');
    expect(r.graceLeft).toBe(90);
  });

  it('is completed when every beneficiary has claimed in full', () => {
    const dead = { ...base, isDead: true, deathDeclarationLedger: 2_000, vestingStartLedger: 2_000, initialVaultBalance: 100n };
    expect(derive(dead, 2_500, undefined, [heir(100n)]).phase).toBe('completed');
    expect(derive(dead, 2_500, undefined, [heir(99n)]).phase).toBe('executing');
  });
});
