import type { CSSProperties } from 'react';

/**
 * A fire clock, the way temples kept time: a stick of incense burns along a dragon boat, and
 * threads laid across it carry brass weights. When the ember burns through a thread, its weight
 * drops into the dish below and rings. Here each thread is one of the vault's states, so the
 * clock reads as what the contract is: a fuse that burns down unless the owner checks in.
 *
 * How far the stick has burned is the CSS variable --burn (0 to 1) on the drawing or any parent;
 * the ember, the ash, the falling weights and the sky in the round window all follow it, so the
 * page can tie it to scrolling (incense.css). The ember flickers and its smoke rises on its own.
 *
 * The threads sit near the start of `count` equal columns, so a list laid out in the same
 * columns below the drawing lines up with them; burnMark gives the --burn at which each falls.
 * Scenery only, hidden from assistive tech.
 */

const W = 1600;
const H = 640;
/** The stick runs from X0 to X1 along the boat's groove at STICK. */
const X0 = 80;
const X1 = 1520;
const STICK = 296;
const f = (n: number) => n.toFixed(1);
const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;

const threadX = (i: number, count: number) => (W * i) / count + 110;
/** The burn (0 to 1) at which thread i of count is reached. */
export const burnMark = (i: number, count: number) => (threadX(i, count) - X0) / (X1 - X0);

/** The boat: a long trough with a curled prow and stern. */
const BOAT = 'M70 300H1530Q1562 300 1574 276Q1586 250 1564 240Q1546 234 1540 250Q1556 248 1558 262Q1558 280 1532 286L1500 372Q800 394 100 372L68 286Q42 280 42 262Q44 248 60 250Q54 234 36 240Q14 250 26 276Q38 300 70 300Z';
/** The paper wall behind: a faint lattice. */
const LATTICE = [
  ...Array.from({ length: 15 }, (_, i) => `M${100 + i * 100} 0V560`),
  ...Array.from({ length: 6 }, (_, i) => `M0 ${40 + i * 90}H${W}`),
].join('');
const SMOKE = 'M0 0C-14 -24 14 -46 0 -72C-14 -98 12 -122 0 -150C-10 -170 8 -188 0 -206';

export function IncenseClock({ count }: { count: number }) {
  const xs = Array.from({ length: count }, (_, i) => threadX(i, count));
  return (
    <svg className="incense" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="ic-ember">
          <stop offset="0" style={{ stopColor: 'var(--washi)', stopOpacity: 0.95 }} />
          <stop offset="0.25" style={{ stopColor: 'var(--sakura)', stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: 'var(--persimmon)', stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id="ic-brass" cx="0.35" cy="0.3">
          <stop offset="0" style={{ stopColor: 'var(--sakura)' }} />
          <stop offset="0.45" style={{ stopColor: 'var(--ember)' }} />
          <stop offset="1" style={{ stopColor: 'var(--sumi-2)' }} />
        </radialGradient>
        <linearGradient id="ic-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ember)' }} />
          <stop offset="1" style={{ stopColor: 'var(--sakura-shade)' }} />
        </linearGradient>
        <clipPath id="ic-pane"><circle cx="800" cy="128" r="96" /></clipPath>
      </defs>

      <path className="incense__lattice" d={LATTICE} />

      {/* the round window: evening outside turns to night as the stick burns */}
      <g clipPath="url(#ic-pane)">
        <rect x="700" y="28" width="200" height="200" fill="url(#ic-sky)" />
        <circle className="incense__sun" cx="800" cy="120" r="34" />
        <rect className="incense__night" x="700" y="28" width="200" height="200" />
        <circle className="incense__moon" cx="770" cy="96" r="20" />
        <path className="incense__hills" d="M704 196Q760 160 812 186Q852 168 900 190V228H704Z" />
      </g>
      <circle className="incense__frame" cx="800" cy="128" r="100" />

      {/* the low table and the brass dishes waiting on it */}
      <path className="incense__wood" d={rect(30, 560, 1540, 18) + rect(56, 578, 1488, 20) + rect(76, 598, 28, 42) + rect(1496, 598, 28, 42)} />
      <path className="incense__lit" d={rect(30, 560, 1540, 3)} />
      {xs.map((x, i) => (
        <g key={i} className="incense__dish" style={{ '--ti': burnMark(i, count) } as CSSProperties}>
          <ellipse className="incense__dish-glow" cx={x} cy="548" rx="70" ry="18" />
          <path d={`M${f(x - 46)} 546Q${f(x)} 566 ${f(x + 46)} 546Z`} fill="url(#ic-brass)" />
          <ellipse className="incense__dish-rim" cx={x} cy="546" rx="46" ry="8" />
        </g>
      ))}

      {/* the boat on its two stands, the ash bed in its groove */}
      <path className="incense__wood" d={rect(250, 372, 30, 190) + rect(1226, 372, 30, 190)} />
      <path className="incense__boat" d={BOAT} />
      <path className="incense__lit" d="M70 300H1530" />
      <path className="incense__bed" d={rect(84, STICK - 6, X1 - X0 + 8, 10)} />

      {/* the stick: unburnt ahead of the ember, grey ash behind it */}
      <path className="incense__stick" d={`M${X0} ${STICK}H${X1}`} />
      <g className="incense__ash" style={{ transformOrigin: `${X0}px ${STICK}px` }}>
        <path d={`M${X0} ${STICK}H${X1}`} />
      </g>

      {/* the threads: each crosses the stick and holds a weight over its dish */}
      {xs.map((x, i) => (
        <g key={i} className="incense__thread" style={{ '--ti': burnMark(i, count) } as CSSProperties}>
          <path className="incense__cord incense__cord--top" d={`M${f(x - 10)} ${STICK - 2}Q${f(x)} ${STICK - 14} ${f(x + 10)} ${STICK - 2}`} />
          <g className="incense__weight">
            <path className="incense__cord" d={`M${f(x)} ${STICK + 4}L${f(x)} 410`} />
            <circle cx={x} cy="424" r="14" fill="url(#ic-brass)" />
            <path className="incense__dish-rim" d={`M${f(x - 5)} 412h10`} />
          </g>
        </g>
      ))}

      {/* the ember, travelling with the burn, and its smoke */}
      <g className="incense__front">
        <circle className="incense__glow" cx={X0} cy={STICK} r="54" fill="url(#ic-ember)" style={{ transformOrigin: `${X0}px ${STICK}px` }} />
        <circle className="incense__coal" cx={X0} cy={STICK} r="6" />
        <g className="incense__smoke" style={{ transformOrigin: `${X0}px ${STICK}px` }}>
          {[0, 1, 2].map((i) => (
            <path key={i} d={SMOKE} transform={`translate(${X0 + (i - 1) * 6} ${STICK - 8})`} style={{ '--i': i } as CSSProperties} />
          ))}
        </g>
      </g>
    </svg>
  );
}
