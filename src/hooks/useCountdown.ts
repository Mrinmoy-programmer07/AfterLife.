import { useEffect, useMemo, useRef, useState } from 'react';
import { PROTOCOL } from '@/config/network';

const LEDGER_MS = PROTOCOL.SECONDS_PER_LEDGER * 1000;
/** Re-anchor only when the estimate drifts further than this from what is shown. */
const RESYNC_MS = 15_000;

/** The wall clock, ticking once a second. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/**
 * When a given ledger closes (or closed), in epoch ms, estimated from the
 * latest ledger seen and the average close time. The estimate is held
 * steady between polls so a countdown never jitters; it re-anchors when the
 * target changes or the chain drifts noticeably from it.
 */
export function useLedgerTime(target: number | null, ledger: number): number | null {
  const [anchor, setAnchor] = useState<{ ledger: number; at: number } | null>(null);
  useEffect(() => {
    if (ledger > 0) setAnchor({ ledger, at: Date.now() });
  }, [ledger]);

  const held = useRef<{ target: number; at: number } | null>(null);
  return useMemo(() => {
    if (target === null || !anchor) {
      held.current = null;
      return null;
    }
    const at = anchor.at + (target - anchor.ledger) * LEDGER_MS;
    const h = held.current;
    if (!h || h.target !== target || Math.abs(h.at - at) > RESYNC_MS) held.current = { target, at };
    return held.current!.at;
  }, [target, anchor]);
}
