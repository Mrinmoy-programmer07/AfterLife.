import { StrKey } from '@stellar/stellar-sdk';
import { PROTOCOL } from '@/config/network';

export const STROOPS_PER_XLM = 10_000_000n;
const XLM_DECIMALS = 7;

/** Stroops to an XLM string, exact, grouped, trimmed to `maxFraction` digits. */
export function formatXlm(stroops: bigint, maxFraction = 2): string {
  const negative = stroops < 0n;
  const abs = negative ? -stroops : stroops;
  const whole = (abs / STROOPS_PER_XLM).toLocaleString('en-US');
  const frac = (abs % STROOPS_PER_XLM)
    .toString()
    .padStart(XLM_DECIMALS, '0')
    .slice(0, maxFraction)
    .replace(/0+$/, '');
  return `${negative ? '-' : ''}${whole}${frac ? `.${frac}` : ''}`;
}

/**
 * Parses a user-typed XLM amount into stroops without floating point.
 * Returns null for anything that is not a positive amount with at most
 * seven decimals.
 */
export function parseXlm(input: string): bigint | null {
  const s = input.trim().replace(/[,\s_]/g, '');
  const m = /^(\d+)(?:\.(\d{0,7}))?$/.exec(s);
  if (!m) return null;
  const whole = BigInt(m[1]);
  const frac = BigInt((m[2] ?? '').padEnd(XLM_DECIMALS, '0'));
  const stroops = whole * STROOPS_PER_XLM + frac;
  return stroops > 0n ? stroops : null;
}

export type DurationUnit = 'minutes' | 'hours' | 'days';
const UNIT_SECONDS: Record<DurationUnit, number> = { minutes: 60, hours: 3_600, days: 86_400 };

export function durationToLedgers(value: number, unit: DurationUnit): number {
  return Math.round((value * UNIT_SECONDS[unit]) / PROTOCOL.SECONDS_PER_LEDGER);
}

/** Ledgers to a short human duration: "2 min", "1 h 20 min", "3 days". */
export function ledgersToDuration(ledgers: number): string {
  const total = Math.max(0, Math.round(ledgers * PROTOCOL.SECONDS_PER_LEDGER));
  if (total < 60) return `${total} s`;
  const mins = Math.round(total / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  if (hours < 48) return rest ? `${hours} h ${rest} min` : `${hours} h`;
  const days = Math.round(hours / 24);
  return `${days} days`;
}

/** Milliseconds as whole days, hours, minutes and seconds; negative counts as zero. */
export function splitMs(ms: number): { d: number; h: number; m: number; s: number } {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86_400), h: Math.floor((t % 86_400) / 3_600), m: Math.floor((t % 3_600) / 60), s: t % 60 };
}

export function bpsToPercent(bps: number): string {
  const pct = bps / 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(2).replace(/0+$/, '')}%`;
}

/** Percent string ("12.5") to basis points, or null if out of range. */
export function percentToBps(input: string): number | null {
  const n = Number(input.trim());
  if (!Number.isFinite(n) || n <= 0 || n > 100) return null;
  const bps = Math.round(n * 100);
  return bps > 0 ? bps : null;
}

export function shortAddress(addr: string, chars = 4): string {
  if (!addr || addr.length <= chars * 2 + 1) return addr;
  return `${addr.slice(0, chars)}…${addr.slice(-chars)}`;
}

/** A G… account address with a valid checksum. */
export function isAccountAddress(addr: string): boolean {
  return StrKey.isValidEd25519PublicKey(addr.trim());
}
