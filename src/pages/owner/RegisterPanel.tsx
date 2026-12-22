import { useState, type FormEvent } from 'react';
import { PROTOCOL } from '@/config/network';
import { actions } from '@/lib/contract';
import { useTx } from '@/hooks/useTx';
import { DurationField, toLedgers, type Duration } from '@/components/DurationField';

/** The owner's empty state: no vault yet, and the one action that makes one. */
export function RegisterPanel() {
  const { run, busy } = useTx();
  const [threshold, setThreshold] = useState<Duration>({ value: '2', unit: 'minutes' });
  const ledgers = toLedgers(threshold);
  const valid = ledgers >= PROTOCOL.MIN_THRESHOLD_LEDGERS;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid) void run('Create vault', (c) => actions.register(c, ledgers));
  };

  return (
    <section className="register well" aria-labelledby="register-head">
      <h1 id="register-head">You have no vault yet</h1>
      <p className="lead">
        Pick how long you can go silent before your guardians may act. Every proof of life resets it.
      </p>
      <form onSubmit={submit} className="register__form" noValidate>
        <DurationField
          label="Inactivity threshold" value={threshold} onChange={setThreshold}
          minLedgers={PROTOCOL.MIN_THRESHOLD_LEDGERS}
        />
        <button type="submit" className="btn btn--primary" disabled={!valid || busy !== null} aria-busy={busy === 'Create vault'}>
          Create vault
        </button>
      </form>
      <p className="muted">On testnet, two minutes lets you run the whole cycle in one sitting.</p>
    </section>
  );
}
