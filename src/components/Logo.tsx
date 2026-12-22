import { DISC, FLOWER_AT, KEYHOLE, KEYHOLE_AT, PETAL, RING, STAMEN, TURNS } from '@/design/brand/mark';

/**
 * The mark: a cherry blossom on an ink disc with a keyhole at its heart, inside one brushed
 * ring like the one round the hero's sun. Colours come from .logo-mark in components.css.
 * public/logo.svg is the same flower without the ring and stamens, for the browser tab.
 */
export function LogoMark({ size = 60 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className="logo-mark">
      <path className="logo-mark__ink" d={RING} />
      <path className="logo-mark__ink" d={DISC} />
      <g transform={FLOWER_AT}>
        {TURNS.map((r) => (
          <g key={r} transform={`rotate(${r})`}>
            <path className="logo-mark__petal" d={PETAL} />
            <path className="logo-mark__heart" d={STAMEN} />
            <circle className="logo-mark__heart" cy="-14.6" r="1.35" />
          </g>
        ))}
        <circle className="logo-mark__heart" r="8.2" />
        <path className="logo-mark__ink" d={KEYHOLE} transform={KEYHOLE_AT} />
      </g>
    </svg>
  );
}
