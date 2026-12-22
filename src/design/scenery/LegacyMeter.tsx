interface LegacyProps {
  /** Share of the entitlement that has vested, 0 to 1. */
  vested: number;
  /** Share of the entitlement already claimed, 0 to 1, never more than vested. */
  claimed: number;
  /** Death is declared and the share is still vesting: the vesting edge moves. */
  flowing?: boolean;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

/**
 * An heir's share as one inked blade, read from the hilt: what is already claimed, what has
 * vested and waits to be claimed, and what is still to vest. Same figures as the claim panel.
 */
export function LegacyMeter({ vested, claimed, flowing = false }: LegacyProps) {
  const v = Math.min(1, Math.max(0, vested));
  const c = Math.min(v, Math.max(0, claimed));
  const parts = [
    { key: 'claimed', label: 'Claimed', value: c },
    { key: 'waiting', label: 'Vested, not yet claimed', value: v - c },
    { key: 'vesting', label: 'Still to vest', value: 1 - v },
  ];
  return (
    <figure
      className="legacy" role="img" data-flowing={flowing || undefined}
      aria-label={`Your inheritance: ${pct(v)} vested, ${pct(c)} claimed`}
    >
      <div className="legacy__blade" aria-hidden="true">
        <span className="legacy__hilt" />
        <span className="legacy__track">
          <span className="legacy__part legacy__part--waiting" style={{ transform: `scaleX(${v})` }} />
          <span className="legacy__part legacy__part--claimed" style={{ transform: `scaleX(${c})` }} />
        </span>
      </div>
      <figcaption className="legacy__key" aria-hidden="true">
        {parts.map((p) => (
          <span key={p.key} className={`legacy__item legacy__item--${p.key}`}>
            <span className="legacy__swatch" />
            {p.label} <b>{pct(p.value)}</b>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
