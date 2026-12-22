/**
 * Horizon lookups the RPC cannot answer: Soroban RPC gives ledger numbers,
 * Horizon gives the wall-clock time each ledger closed.
 */
import { config } from '@/config/network';

/** When a ledger closed, in epoch ms. Fails if Horizon has not ingested it yet. */
export async function ledgerCloseTime(sequence: number): Promise<number> {
  const res = await fetch(`${config.horizonUrl}/ledgers/${sequence}`);
  if (!res.ok) throw new Error(`Horizon has no ledger ${sequence} yet (HTTP ${res.status})`);
  const body = (await res.json()) as { closed_at?: string };
  const ms = Date.parse(body.closed_at ?? '');
  if (!Number.isFinite(ms)) throw new Error(`Horizon returned no close time for ledger ${sequence}`);
  return ms;
}
