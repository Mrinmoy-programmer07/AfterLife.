/** The shared parts that need the Stellar SDK, kept out of ui.tsx so pages without a vault never load it. */
import { useState, type FormEvent } from 'react';
import { isAccountAddress } from '@/lib/address';
import { explain } from '@/lib/contract';

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <p><strong>Could not load this from the network.</strong> {explain(error)}</p>
      {onRetry && <button type="button" className="btn btn--sm" onClick={onRetry}>Try again</button>}
    </div>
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
            onChange={(e) => setValue(e.target.value)} placeholder="G…" spellCheck={false} autoComplete="off" autoCapitalize="characters" autoCorrect="off"
            aria-invalid={error ? 'true' : undefined} aria-describedby="owner-help"
          />
          <button type="submit" className="btn btn--sm">Look up vault</button>
        </div>
        <p id="owner-help" className="help" data-tone={error ? 'error' : undefined} aria-live="polite">{error}</p>
      </div>
    </form>
  );
}
