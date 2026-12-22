import type { ReactNode } from 'react';
import { explorerLink } from '@/config/network';
import { shortAddress } from '@/lib/format';
import { PHASE_LABEL, type Reading } from '@/lib/protocolState';

/** The live protocol phase, keyed by its step on the heat ramp. */
export function PhaseChip({ reading }: { reading: Reading }) {
  return (
    <span className="phase" role="status">
      <span className="ramp" data-heat={reading.heat} aria-hidden="true" />
      {PHASE_LABEL[reading.phase]}
    </span>
  );
}

export function Address({ value, short = true }: { value: string; short?: boolean }) {
  return (
    <a className="mono address" href={explorerLink.account(value)} target="_blank" rel="noreferrer" title={value}>
      {short ? shortAddress(value, 6) : value}
    </a>
  );
}

export function Stat({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd className="figure">{children}</dd>
      {note && <dd className="stat__note">{note}</dd>}
    </div>
  );
}

/** Loading: skeleton rows in the shape of what is coming. */
export function Loading({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div className="loading" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton" />)}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="state">
      <p><strong>{title}</strong></p>
      {children}
    </div>
  );
}
