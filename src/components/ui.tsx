import { useState, type FormEvent, type ReactNode } from 'react';
import { explorerLink } from '@/config/network';
import { explain } from '@/lib/contract';
import { isAccountAddress, shortAddress } from '@/lib/format';
import { PHASE_LABEL, type Reading } from '@/lib/protocolState';
import { useWallet } from '@/wallet/WalletProvider';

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

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <p><strong>Could not load this from the network.</strong> {explain(error)}</p>
      {onRetry && <button type="button" className="btn btn--sm" onClick={onRetry}>Try again</button>}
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

/** Renders children only once a wallet is connected. */
export function ConnectGate({ why, children }: { why: string; children: ReactNode }) {
  const { address, connect, connecting } = useWallet();
  if (address) return <>{children}</>;
  return (
    <section className="gate well">
      <h1>Connect a wallet</h1>
      <p className="lead">{why}</p>
      <button type="button" className="btn btn--primary" onClick={() => void connect()} aria-busy={connecting} disabled={connecting}>
        {connecting ? 'Opening wallets…' : 'Connect wallet'}
      </button>
    </section>
  );
}

/** Asks for the owner whose vault a guardian or beneficiary acts on. */
export function OwnerLookup({ initial, onSubmit }: { initial: string; onSubmit: (owner: string) => void }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    if (!isAccountAddress(v)) {
      setError('That is not a valid Stellar account. It starts with G and has 56 characters.');
      return;
    }
    setError('');
    onSubmit(v);
  };

  return (
    <form className="lookup" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="owner">Owner&rsquo;s Stellar address</label>
        <div className="lookup__row">
          <input
            id="owner" name="owner" className="input input--mono" value={value}
            onChange={(e) => setValue(e.target.value)} placeholder="G…" spellCheck={false} autoComplete="off"
            aria-invalid={error ? 'true' : undefined} aria-describedby="owner-help"
          />
          <button type="submit" className="btn btn--sm">Look up vault</button>
        </div>
        <p id="owner-help" className="help" data-tone={error ? 'error' : undefined} aria-live="polite">{error}</p>
      </div>
    </form>
  );
}
