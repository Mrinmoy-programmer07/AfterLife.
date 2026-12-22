import { useState, type FormEvent } from 'react';
import { PROTOCOL } from '@/config/network';
import { actions } from '@/lib/contract';
import type { Protocol } from '@/lib/types';
import { useTx } from '@/hooks/useTx';
import { DurationField, toLedgers, type Duration } from '@/components/DurationField';

export function ThresholdPanel({ protocol }: { protocol: Protocol }) {
  const { run, busy } = useTx();
  const [d, setD] = useState<Duration>({ value: '', unit: 'minutes' });
  const ledgers = toLedgers(d);
  const valid = ledgers >= PROTOCOL.MIN_THRESHOLD_LEDGERS && ledgers !== protocol.inactivityThresholdLedgers;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (valid && (await run('Change threshold', (c) => actions.updateThreshold(c, ledgers)))) setD({ ...d, value: '' });
  };

  return (
    <section className="panel" aria-labelledby="threshold-head">
      <div className="panel__head">
        <h2 id="threshold-head">Threshold</h2>
        <p className="muted">Changing it also counts as proof of life and clears any guardian votes.</p>
      </div>
      <form className="addrow addrow--threshold" onSubmit={submit} noValidate>
        <DurationField label="New threshold" value={d} onChange={setD} minLedgers={PROTOCOL.MIN_THRESHOLD_LEDGERS} disabled={protocol.isDead} />
        <button type="submit" className="btn btn--sm addrow__btn" disabled={!valid || busy !== null || protocol.isDead} aria-busy={busy === 'Change threshold'}>
          Change threshold
        </button>
      </form>
    </section>
  );
}
