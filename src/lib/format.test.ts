import { describe, expect, it } from 'vitest';
import {
  splitMs,
  bpsToPercent, durationToLedgers, formatXlm,
  ledgersToDuration, parseXlm, percentToBps, shortAddress,
} from './format';
import { isAccountAddress } from './address';

describe('formatXlm', () => {
  it('formats whole and fractional XLM exactly', () => {
    expect(formatXlm(0n)).toBe('0');
    expect(formatXlm(10_000_000n)).toBe('1');
    expect(formatXlm(12_345_670_000n)).toBe('1,234.56');
    expect(formatXlm(1n, 7)).toBe('0.0000001');
    expect(formatXlm(-15_000_000n)).toBe('-1.5');
  });
});

describe('parseXlm', () => {
  it('parses without floating point error', () => {
    expect(parseXlm('1')).toBe(10_000_000n);
    expect(parseXlm('0.1')).toBe(1_000_000n);
    expect(parseXlm('1,000.0000001')).toBe(10_000_000_001n);
    expect(parseXlm('90071992547.4099')).toBe(900_719_925_474_099_000n);
  });
  it('rejects junk, zero and too many decimals', () => {
    for (const bad of ['', 'abc', '-1', '0', '1.12345678', '1e5']) {
      expect(parseXlm(bad)).toBeNull();
    }
  });
});

describe('durations', () => {
  it('converts both ways at 5 s a ledger', () => {
    expect(durationToLedgers(2, 'minutes')).toBe(24);
    expect(durationToLedgers(1, 'days')).toBe(17_280);
    expect(ledgersToDuration(24)).toBe('2 min');
    expect(ledgersToDuration(720)).toBe('1 h');
    expect(ledgersToDuration(960)).toBe('1 h 20 min');
    expect(ledgersToDuration(17_280 * 30)).toBe('30 days');
  });
});

describe('allocations', () => {
  it('round-trips percent and basis points', () => {
    expect(bpsToPercent(5_000)).toBe('50%');
    expect(bpsToPercent(1_250)).toBe('12.5%');
    expect(percentToBps('12.5')).toBe(1_250);
    expect(percentToBps('0')).toBeNull();
    expect(percentToBps('101')).toBeNull();
  });
});

describe('addresses', () => {
  const addr = 'GDMZTVFVYFJHBABTPEAOQSMKVUA2UOAYLPWVZSO334KCE3B2GHSPP6DE';
  it('validates the checksum', () => {
    expect(isAccountAddress(addr)).toBe(true);
    expect(isAccountAddress(addr.replace('VUA2', 'VU2'))).toBe(false);
  });
  it('shortens', () => {
    expect(shortAddress(addr)).toBe('GDMZ…P6DE');
  });
});

describe('countdowns', () => {
  it('splits milliseconds into days, hours, minutes and seconds', () => {
    expect(splitMs(((2 * 24 + 3) * 3_600 + 4 * 60 + 5) * 1000 + 999)).toEqual({ d: 2, h: 3, m: 4, s: 5 });
    expect(splitMs(59_999)).toEqual({ d: 0, h: 0, m: 0, s: 59 });
  });
  it('never goes below zero', () => {
    expect(splitMs(-5_000)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
  });
});
