import { useMemo, type CSSProperties } from 'react';
import { seeded } from '../seeded';
import { grow, Wood } from '../sakura/SakuraBranch';
import { ridge, roof } from './Scenery';

/**
 * A painting drawn as a vector scene instead of a pasted picture, so it is sharp at any size and
 * every part of it can move on its own. It is one 1600 x 900 drawing meant for a Backdrop
 * (w 1600, h 900): the canvas keeps that ratio and crops it, so the words' side is always calm.
 *
 *  - BellScene: a temple belfry at dusk. A hanging log swings in and strikes the bell, the bell
 *    sways and its toll ripples out, mist drifts through the valley, a cherry branch sways.
 *
 * (The guild's vault and the torii stairway are generated paintings that move through
 * LivingPicture instead; see Landing.tsx.)
 *
 * Every loop pauses off screen and stands still under reduced motion (paintings.css). Colours
 * all come from the theme's tokens. Scenery only: the Backdrop hides it from assistive tech.
 */

const W = 1600;
const H = 900;
const f = (n: number) => n.toFixed(1);
const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
const origin = (x: number, y: number) => ({ transformOrigin: `${x}px ${y}px` }) as CSSProperties;

type Stop = [offset: number, token: string, opacity?: number];
const stops = (list: Stop[]) => list.map(([o, c, a = 1], i) => <stop key={i} offset={o} style={{ stopColor: `var(--${c})`, stopOpacity: a }} />);
function Linear({ id, list, across = false }: { id: string; list: Stop[]; across?: boolean }) {
  return <linearGradient id={id} x1="0" y1="0" x2={across ? 1 : 0} y2={across ? 0 : 1}>{stops(list)}</linearGradient>;
}
function Radial({ id, list }: { id: string; list: Stop[] }) {
  return <radialGradient id={id}>{stops(list)}</radialGradient>;
}

/** A painted sun: the disc with its brush edge and flecks, and a warm glow that breathes. */
function PaintedSun({ id, cx, cy, r }: { id: string; cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle className="ptg-glow" cx={cx} cy={cy} r={r * 2.2} fill={`url(#${id})`} style={origin(cx, cy)} />
      <circle className="sun__disc" cx={cx} cy={cy} r={r} filter="url(#ink-rough)" />
      <circle className="sun__grain" cx={cx} cy={cy} r={r} filter="url(#sun-grain)" />
    </g>
  );
}

/** One pine: a trunk and three ragged tiers. */
function pine(x: number, base: number, h: number) {
  let d = rect(x - h * 0.025, base - h * 0.22, h * 0.05, h * 0.22 + 1);
  for (let t = 0; t < 3; t++) {
    const ty = base - h * 0.16 - t * h * 0.26;
    const tw = h * 0.44 * (1 - t * 0.27);
    d += `M${f(x - tw / 2)} ${f(ty)}L${f(x - tw * 0.18)} ${f(ty - h * 0.2)}L${f(x)} ${f(ty - h * 0.44)}L${f(x + tw * 0.2)} ${f(ty - h * 0.22)}L${f(x + tw / 2)} ${f(ty)}Z`;
  }
  return d;
}

/** A band of pines along a ground line, filled down to the bottom edge. */
function forest(seed: number, x0: number, x1: number, base: number, hMin: number, hMax: number, gap: number) {
  const r = seeded(seed);
  let d = `M${x0} ${base}L${x1} ${base}L${x1} ${H}L${x0} ${H}Z`;
  for (let x = x0; x < x1; x += gap * (0.55 + r() * 0.9)) d += pine(x, base + r() * 10, hMin + r() * (hMax - hMin));
  return d;
}

/* ------------------------------------------------------------------ the bell at dusk */

export function BellScene() {
  const art = useMemo(() => {
    const far = ridge(41, W, H, [[700, 360, 170], [1060, 290, 150], [300, 240, 230], [1480, 260, 160]]);
    const mid = ridge(42, W, H, [[460, 250, 190], [860, 205, 170], [1320, 190, 210], [120, 170, 180]]);
    const woods = forest(43, -40, W + 40, 842, 46, 108, 20);
    const branch = grow(14, 0.5, [{ start: [W + 20, 8], angle: Math.PI - 0.12, length: 340, width: 20, depth: 2 }], 0);
    // the stone base, block by block
    let joints = '';
    for (let row = 0; row < 4; row++) {
      const y = 800 + row * 26;
      joints += `M${1052 - row * 5} ${y}H${1448 + row * 5}`;
      for (let x = 1066 + (row % 2) * 30; x < 1440; x += 62) joints += `M${x} ${y}v26`;
    }
    let tiles = '';
    for (let i = -14; i <= 14; i++) tiles += `M${1250 + i * 7} 248L${1250 + i * 21} 410`;
    let studs = '';
    for (const px of [1196, 1282]) for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) studs += `M${px + c * 10 + 2.6} ${494 + r * 10}a2.6 2.6 0 1 0 -5.2 0a2.6 2.6 0 1 0 5.2 0Z`;
    return { far, mid, woods, branch, joints, tiles, studs };
  }, []);

  return (
    <svg className="ptg ptg--bell" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <Linear id="pb-sky" list={[[0, 'sumi'], [0.34, 'temple'], [0.6, 'ember'], [0.78, 'persimmon']]} />
        <Radial id="pb-glow" list={[[0, 'sakura', 0.55], [0.45, 'persimmon', 0.22], [1, 'persimmon', 0]]} />
        <Linear id="pb-metal" across list={[[0, 'sumi'], [0.18, 'ember', 0.9], [0.34, 'sumi-2'], [0.78, 'sumi'], [1, 'sumi']]} />
        <clipPath id="pb-roof"><path d={roof(1250, 410, 290, 170)} /></clipPath>
      </defs>

      <rect width={W} height={H} fill="url(#pb-sky)" />
      <PaintedSun id="pb-glow" cx={1010} cy={270} r={158} />

      <path className="ptg-far" d={art.far} />
      <ellipse className="ptg-mist ptg-drift" cx="620" cy="640" rx="380" ry="40" filter="url(#mist-blur)" />
      <path className="ptg-mid" d={art.mid} />
      <ellipse className="ptg-mist ptg-drift ptg-drift--slow" cx="980" cy="760" rx="460" ry="44" filter="url(#mist-blur)" />
      <path className="ptg-near" d={art.woods} filter="url(#ink-rough)" />

      {/* the toll: rings spread from the bell each time it is struck */}
      <g className="ptg-toll">
        {[0, 1, 2].map((i) => <circle key={i} className="ptg-ring" cx="1250" cy="580" r="330" style={{ ...origin(1250, 580), '--i': i } as CSSProperties} />)}
      </g>

      {/* the belfry: a stone base, four posts, one great roof */}
      <g filter="url(#ink-rough)">
        <path className="ptg-stone" d="M1036 900L1056 792L1444 792L1464 900Z" />
        <path className="ptg-joints" d={art.joints} />
        <path className="ptg-wood" d={rect(1048, 778, 404, 16)} />
        <path className="ptg-wood-far" d={rect(1112, 440, 16, 340) + rect(1372, 440, 16, 340)} />
        <path className="ptg-wood-far" d={rect(1110, 712, 280, 10)} />
        <path className="ptg-roof-under" d={roof(1250, 424, 272, 150)} />
        <path className="ptg-wood" d={roof(1250, 410, 290, 170)} />
        <path className="ptg-tiles" d={art.tiles} clipPath="url(#pb-roof)" />
        <path className="ptg-wood" d={rect(1176, 230, 148, 14) + 'M1172 246q-8 -22 8 -34l6 34ZM1328 246q8 -22 -8 -34l-6 34Z'} />
        <path className="ptg-wood" d={rect(1058, 424, 384, 22) + rect(1070, 404, 42, 22) + rect(1388, 404, 42, 22) + rect(1229, 404, 42, 22)} />
        <path className="ptg-wood" d={rect(1078, 430, 26, 352) + rect(1396, 430, 26, 352)} />
        <path className="ptg-lit" d={rect(1078, 430, 5, 352) + rect(1396, 430, 5, 352) + rect(1058, 424, 384, 3)} />
      </g>

      {/* the bell sways after each strike */}
      <g className="ptg-bell" style={origin(1250, 450)}>
        <path className="ptg-wood" d={rect(1246, 444, 8, 16)} />
        <path className="ptg-bell-loop" d="M1234 474q0 -18 16 -18q16 0 16 18" />
        <path d="M1186 488Q1186 470 1250 466Q1314 470 1314 488L1322 668Q1324 682 1336 688L1164 688Q1176 682 1178 668Z" fill="url(#pb-metal)" />
        <path className="ptg-bell-line" d="M1184 522H1316M1182 604H1318M1180 640H1320M1222 488V604M1278 488V604" />
        <path className="ptg-stud" d={art.studs} />
        <circle className="ptg-bell-line" cx="1212" cy="622" r="11" />
        <path className="ptg-bell-rim" d="M1166 686Q1250 698 1334 686" />
      </g>

      {/* the striker: a log on two ropes, drawn back, then let go */}
      <g className="ptg-striker" style={origin(1105, 446)}>
        <path className="ptg-rope" d="M1062 446V612M1150 446V612" />
        <path className="ptg-log" d="M1040 604H1180Q1190 604 1190 618Q1190 632 1180 632H1040Q1026 632 1026 618Q1026 604 1040 604Z" />
        <path className="ptg-lit" d="M1040 604H1180v3H1040Z" />
      </g>

      <g className="ptg-sway" style={origin(W, 8)}><Wood limbs={art.branch.limbs} blooms={art.branch.blooms} /></g>
    </svg>
  );
}
