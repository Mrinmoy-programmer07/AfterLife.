import { useMemo } from 'react';
import { seeded } from '../seeded';

const f = (n: number) => n.toFixed(1);
const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;

/** A plain sun disc with flecks, and the brush ring of an enso around it. Never rays. */
export function Sun({ className = '', ring = true }: { className?: string; ring?: boolean }) {
  return (
    <svg className={`sun ${className}`} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <circle className="sun__disc" cx="100" cy="100" r="80" filter="url(#ink-rough)" />
      <circle className="sun__grain" cx="100" cy="100" r="80" filter="url(#sun-grain)" />
      {ring && (
        <circle
          className="sun__ring" cx="100" cy="100" r="92" pathLength={100}
          strokeDasharray="84 16" transform="rotate(-70 100 100)" filter="url(#ink-rough)"
        />
      )}
    </svg>
  );
}

/** One upturned roof: concave slopes from the ridge down to lifted eave tips. */
export function roof(cx: number, y: number, half: number, h: number) {
  const lift = h * 0.42;
  return `M${f(cx - half)} ${f(y - lift)}Q${f(cx - half * 0.58)} ${f(y - h * 0.18)} ${f(cx - half * 0.24)} ${f(y - h)}`
    + `L${f(cx + half * 0.24)} ${f(y - h)}Q${f(cx + half * 0.58)} ${f(y - h * 0.18)} ${f(cx + half)} ${f(y - lift)}`
    + `Q${f(cx + half * 0.74)} ${f(y + 1)} ${f(cx + half * 0.5)} ${f(y + 1)}L${f(cx - half * 0.5)} ${f(y + 1)}`
    + `Q${f(cx - half * 0.74)} ${f(y + 1)} ${f(cx - half)} ${f(y - lift)}Z`;
}

function pagodaPath(cx: number, base: number, w: number, tiers: number) {
  let d = rect(cx - w * 0.4, base - 10, w * 0.8, 10);
  let y = base - 10;
  let tw = w;
  for (let i = 0; i < tiers; i++) {
    const bodyH = tw * (i === 0 ? 0.3 : 0.18);
    const bodyW = tw * 0.5;
    d += rect(cx - bodyW / 2, y - bodyH, bodyW, bodyH);
    // a balcony rail under each roof above the first
    if (i > 0) d += rect(cx - bodyW * 0.62, y - 3, bodyW * 1.24, 3);
    y -= bodyH;
    const h = tw * 0.17;
    d += roof(cx, y, tw / 2, h);
    y -= h * 0.82;
    tw *= 0.83;
  }
  const spire = tw * 0.95;
  d += rect(cx - 1.6, y - spire, 3.2, spire);
  for (let k = 1; k <= 5; k++) d += rect(cx - 4.2, y - spire * (k / 6.5) - 1, 8.4, 2);
  d += `M${f(cx)} ${f(y - spire - 7)}l3 4l-3 4l-3 -4Z`;
  return d;
}

export function Pagoda({ className = '', tiers = 5 }: { className?: string; tiers?: number }) {
  const d = useMemo(() => pagodaPath(100, 400, 150, tiers), [tiers]);
  return (
    <svg className={`silhouette pagoda ${className}`} viewBox="0 125 200 275" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
      <path d={d} />
    </svg>
  );
}

export function Torii({ className = '' }: { className?: string }) {
  const W = 300, H = 260, cx = 150, base = 260;
  const top = base - H * 0.93;
  const d = [
    // pillars, a little wider at the foot
    `M${cx - 98} ${base}L${cx - 92} ${top + 30}L${cx - 78} ${top + 30}L${cx - 76} ${base}Z`,
    `M${cx + 98} ${base}L${cx + 92} ${top + 30}L${cx + 78} ${top + 30}L${cx + 76} ${base}Z`,
    rect(cx - 124, base - H * 0.68, 248, 12),                     // nuki
    rect(cx - 6, top + 24, 12, base - H * 0.68 - top - 24),         // gakuzuka
    rect(cx - 132, top + 20, 264, 13),                              // shimaki
    `M${cx - W * 0.53} ${top - 8}Q${cx} ${top + 14} ${cx + W * 0.53} ${top - 8}L${cx + W * 0.47} ${top + 16}Q${cx} ${top + 30} ${cx - W * 0.47} ${top + 16}Z`, // kasagi
  ].join('');
  return (
    <svg className={`silhouette torii ${className}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
      <path d={d} />
    </svg>
  );
}

/** A shrine hall (haiden) on its stone platform: one great upturned roof, a gabled porch over the steps. */
export function Shrine({ className = '' }: { className?: string }) {
  const d = useMemo(() => [
    rect(10, 236, 380, 24), rect(30, 228, 340, 8),                    // platform and its lip
    rect(160, 248, 80, 4), rect(166, 240, 68, 4), rect(172, 232, 56, 4), // steps
    rect(56, 150, 10, 78), rect(126, 150, 10, 78), rect(264, 150, 10, 78), rect(334, 150, 10, 78), // pillars
    rect(46, 198, 308, 6), rect(46, 214, 308, 3),                      // railing
    rect(60, 150, 280, 14),                                            // tie beam
    roof(200, 152, 196, 74),                                            // the great roof
    rect(150, 68, 100, 9), 'M150 70L138 52L144 50L156 68ZM250 70L262 52L256 50L244 68Z', // ridge and its crossed chigi
    roof(200, 192, 58, 26),                                             // porch gable
  ].join(''), []);
  return (
    <svg className={`silhouette shrine ${className}`} viewBox="0 40 400 220" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
      <path d={d} />
    </svg>
  );
}

/** A stone lantern (toro). With `lit`, its firebox glows. */
export function Lantern({ className = '', lit = false }: { className?: string; lit?: boolean }) {
  const body = [
    rect(14, 112, 52, 8), rect(22, 104, 36, 8), rect(34, 60, 12, 44), rect(18, 52, 44, 8),
    rect(22, 30, 8, 22), rect(50, 30, 8, 22), rect(30, 30, 20, 4), rect(30, 48, 20, 4),
    'M6 30Q22 26 30 12L50 12Q58 26 74 30L66 31Q40 22 14 31Z', rect(36, 4, 8, 8), 'M40 -2l5 6h-10Z',
  ].join('');
  return (
    <svg className={`silhouette lantern ${className}`} data-lit={lit || undefined} viewBox="0 -4 80 124" aria-hidden="true" focusable="false">
      <rect className="lantern__light" x="30" y="34" width="20" height="14" />
      <path d={body} />
    </svg>
  );
}

/** A ridge line: a few peaks plus seeded jitter, closed to the bottom edge. */
export function ridge(seed: number, w: number, h: number, peaks: [number, number, number][]) {
  const r = seeded(seed);
  let d = `M0 ${h}`;
  for (let x = 0; x <= w; x += 8) {
    let y = 0;
    for (const [px, ph, pw] of peaks) y = Math.max(y, ph * Math.exp(-(((x - px) / pw) ** 2)));
    y += (r() - 0.5) * 5 + Math.sin(x * 0.07) * 2;
    d += `L${x} ${f(h - y)}`;
  }
  return `${d}L${w} ${h}Z`;
}

/** Layered mountains fading into mist, far ridges paler. */
export function Mountains({ className = '', seed = 3 }: { className?: string; seed?: number }) {
  const layers = useMemo(() => [
    ridge(seed, 800, 300, [[520, 230, 120], [690, 170, 90], [300, 120, 140]]),
    ridge(seed + 1, 800, 300, [[640, 150, 110], [420, 110, 120], [150, 70, 160]]),
    ridge(seed + 2, 800, 300, [[720, 90, 90], [520, 60, 140], [240, 40, 200]]),
  ], [seed]);
  return (
    <svg className={`mountains ${className}`} viewBox="0 0 800 300" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax slice">
      <path className="mountains__far" d={layers[0]} />
      <ellipse className="mist" cx="560" cy="210" rx="260" ry="34" filter="url(#mist-blur)" />
      <path className="mountains__mid" d={layers[1]} />
      <ellipse className="mist" cx="360" cy="262" rx="300" ry="30" filter="url(#mist-blur)" />
      <path className="mountains__near" d={layers[2]} />
      <ellipse className="mist mist--low" cx="620" cy="296" rx="280" ry="26" filter="url(#mist-blur)" />
    </svg>
  );
}

/** The rock the owner stands on: an ink mound with a brushed top. A lower crown flattens its top. */
export function Hill({ className = '', crown = 0.7 }: { className?: string; crown?: number }) {
  const d = useMemo(() => {
    const r = seeded(21);
    let s = 'M0 160';
    for (let x = 0; x <= 900; x += 12) {
      const t = x / 900;
      const y = 160 - Math.sin(t * Math.PI) ** crown * 118 + (r() - 0.5) * 9;
      s += `L${x} ${f(y)}`;
    }
    return `${s}L900 160Z`;
  }, [crown]);
  return (
    <svg className={`hill ${className}`} viewBox="0 0 900 160" aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <path d={d} filter="url(#ink-rough)" />
    </svg>
  );
}

/** Scrolling cloud bands, drawn as a thin line, as on a screen painting. */
export function Clouds({ className = '' }: { className?: string }) {
  return (
    <svg className={`clouds ${className}`} viewBox="0 0 220 60" aria-hidden="true" focusable="false">
      <path d="M4 44H150C170 44 176 26 162 20C150 15 140 26 150 33C156 37 164 32 160 27M60 30H118C134 30 138 14 126 10C116 7 110 18 118 22M120 54H214" />
    </svg>
  );
}

/** The ragged top of a band of sumi ink, where it meets the painting above. */
export function InkEdge({ className = '', seed = 31 }: { className?: string; seed?: number }) {
  const d = useMemo(() => {
    const r = seeded(seed);
    let s = 'M0 48';
    for (let x = 0; x <= 1200; x += 10) {
      const y = 24 + Math.sin(x * 0.011 + seed) * 8 + Math.sin(x * 0.037) * 4 + (r() - 0.5) * 7;
      s += `L${x} ${f(y)}`;
    }
    return `${s}L1200 48Z`;
  }, [seed]);
  return (
    <svg className={`ink-edge ${className}`} viewBox="0 0 1200 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} filter="url(#ink-rough)" />
    </svg>
  );
}
