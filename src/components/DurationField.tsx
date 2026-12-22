import { useId } from 'react';
import { durationToLedgers, ledgersToDuration, type DurationUnit } from '@/lib/format';

export interface Duration {
  value: string;
  unit: DurationUnit;
}

export const toLedgers = (d: Duration) => {
  const n = Number(d.value);
  return Number.isFinite(n) && n > 0 ? durationToLedgers(n, d.unit) : 0;
};

/** A number and a unit, with the ledger count it becomes shown beneath. */
export function DurationField({
  label, value, onChange, minLedgers = 1, disabled,
}: {
  label: string;
  value: Duration;
  onChange: (d: Duration) => void;
  minLedgers?: number;
  disabled?: boolean;
}) {
  const id = useId();
  const ledgers = toLedgers(value);
  const tooShort = value.value !== '' && ledgers < minLedgers;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="duration">
        <input
          id={id} className="input" type="number" inputMode="decimal" min="0" step="any"
          value={value.value} disabled={disabled}
          aria-invalid={tooShort ? 'true' : undefined} aria-describedby={`${id}-help`}
          onChange={(e) => onChange({ ...value, value: e.target.value })}
        />
        <select
          className="select" aria-label={`${label} unit`} value={value.unit} disabled={disabled}
          onChange={(e) => onChange({ ...value, unit: e.target.value as DurationUnit })}
        >
          <option value="minutes">minutes</option>
          <option value="hours">hours</option>
          <option value="days">days</option>
        </select>
      </div>
      <p id={`${id}-help`} className="help" data-tone={tooShort ? 'error' : undefined}>
        {tooShort
          ? `At least ${ledgersToDuration(minLedgers)} (${minLedgers} ledgers).`
          : ledgers > 0 ? `${ledgers.toLocaleString('en-US')} ledgers` : ''}
      </p>
    </div>
  );
}
