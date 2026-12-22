import { useMemo, type CSSProperties } from 'react';
import { seeded } from '../seeded';
import { grow, Wood, type LimbStart } from '../sakura/SakuraBranch';
import { ridge, roof } from './Scenery';

/**
 * Two of the homepage's paintings, drawn as vector scenes instead of pasted pictures, so they
 * are sharp at any size and every part of them can move on its own. Each is one 1600 x 900
 * drawing meant for a Backdrop (w 1600, h 900): the canvas keeps that ratio and crops it, so
 * the words' side is always the calm side.
 *
 *  - BellScene: a temple belfry at dusk. A hanging log swings in and strikes the bell, the bell
 *    sways and its toll ripples out, mist drifts through the valley, a cherry branch sways.
 *  - ToriiScene: a tunnel of torii up a mountain to the shrine on its summit, the sun behind it.
 *    The lamps beside the stairs light one by one up the mountain, the cherry trees sway.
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

/** A torii, measured from the middle of its feet, `w` across its top beam and `h` tall (by default its own proportions). */
function torii(cx: number, base: number, w: number, h = w * 0.807) {
  const s = w / 300;
  const v = h / 242;
  const top = base - h;
  const x = (n: number) => f(cx + n * s);
  const y = (n: number) => f(top + n * v);
  return [
    `M${x(-98)} ${f(base)}L${x(-92)} ${y(30)}L${x(-78)} ${y(30)}L${x(-76)} ${f(base)}Z`,
    `M${x(98)} ${f(base)}L${x(92)} ${y(30)}L${x(78)} ${y(30)}L${x(76)} ${f(base)}Z`,
    rect(cx - 124 * s, top + 65 * v, 248 * s, 12 * s),
    rect(cx - 6 * s, top + 24 * v, 12 * s, 41 * v),
    rect(cx - 132 * s, top + 20 * v, 264 * s, 13 * s),
    `M${x(-159)} ${f(top - 8 * s)}Q${f(cx)} ${f(top + 14 * s)} ${x(159)} ${f(top - 8 * s)}L${x(141)} ${f(top + 16 * s)}Q${f(cx)} ${f(top + 30 * s)} ${x(-141)} ${f(top + 16 * s)}Z`,
  ].join('');
}

/** A cherry tree grown from its foot. */
function cherry(seed: number, x: number, base: number, size: number, bloom = 0.72) {
  const k = size / 250;
  const starts: LimbStart[] = [
    { start: [x, base], angle: -1.6, length: 250 * k, width: 30 * k, depth: 3 },
    { start: [x, base - 110 * k], angle: -2.4, length: 210 * k, width: 16 * k, depth: 2 },
    { start: [x, base - 130 * k], angle: -0.7, length: 220 * k, width: 16 * k, depth: 2 },
  ];
  return grow(seed, bloom, starts, 10);
}

/** Blossoms seen from afar: the soft mass behind the flowers. */
function Clouds({ blooms, r }: { blooms: { x: number; y: number }[]; r: number }) {
  return (
    <g className="ptg-bloom-mass">
      {blooms.map((b, i) => <circle key={i} cx={f(b.x)} cy={f(b.y)} r={r} />)}
    </g>
  );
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

/* ------------------------------------------------------------------ the torii stairway */

const STAIR_TOP = 352;
const SUMMIT = 1190;
/** The stairway's half width at a height: wide at the foot, a thread at the summit. */
const half = (y: number) => 14 + (186 - 14) * ((y - STAIR_TOP) / (H - STAIR_TOP));
/** The mountain's outline, its summit a short plateau under the shrine. */
function edge(x: number) {
  if (x < 1120) return STAIR_TOP + 560 * Math.min(1, ((1120 - x) / 420) ** 1.25);
  if (x > 1260) return STAIR_TOP + 560 * Math.min(1, ((x - 1260) / 420) ** 1.15);
  return STAIR_TOP;
}

export function ToriiScene() {
  const art = useMemo(() => {
    const far = ridge(61, W, H, [[420, 300, 200], [1520, 340, 170], [760, 220, 200]]);
    let mountain = `M640 ${H}`;
    for (let x = 640; x <= 1740; x += 10) mountain += `L${x} ${f(edge(x))}`;
    mountain += `L1740 ${H}Z`;
    // pines over both flanks, clear of the stairway, larger as they come nearer
    const r = seeded(62);
    let pines = '';
    for (let i = 0; i < 260; i++) {
      const x = 700 + r() * 1000;
      const y = edge(x) + 24 + r() * (H - edge(x));
      if (y > H + 20 || Math.abs(x - SUMMIT) < half(y) + 26) continue;
      pines += pine(x, y, 26 + ((y - STAIR_TOP) / (H - STAIR_TOP)) * 70 + r() * 16);
    }
    let steps = '';
    for (let k = 1; k <= 56; k++) {
      const y = STAIR_TOP + (H - STAIR_TOP) * (k / 56) ** 1.45;
      steps += `M${f(SUMMIT - half(y))} ${f(y)}H${f(SUMMIT + half(y))}`;
    }
    const gates = Array.from({ length: 8 }, (_, i) => {
      const y = STAIR_TOP + (H - STAIR_TOP) * ((i + 1) / 8.4) ** 1.55;
      // taller than wide, so each nearer gate frames the ones beyond it
      return { y, w: half(y) * 2.4, h: half(y) * 4.2 };
    });
    const left = cherry(63, 880, 830, 250);
    const right = cherry(64, 1500, 800, 230);
    const shrine = rect(1124, 340, 132, 14) + rect(1142, 300, 96, 42) + roof(SUMMIT, 302, 80, 46) + rect(1172, 254, 36, 6);
    return { far, mountain, pines, steps, gates, left, right, shrine };
  }, []);
  const stair = `M${SUMMIT - half(STAIR_TOP)} ${STAIR_TOP}H${SUMMIT + half(STAIR_TOP)}L${SUMMIT + half(H)} ${H}H${SUMMIT - half(H)}Z`;

  return (
    <svg className="ptg ptg--torii" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <Linear id="pt-sky" list={[[0, 'ember'], [0.32, 'persimmon'], [0.72, 'sakura-shade']]} />
        <Radial id="pt-glow" list={[[0, 'sakura', 0.6], [0.45, 'persimmon', 0.25], [1, 'persimmon', 0]]} />
        <Radial id="pt-lamp" list={[[0, 'sakura', 0.9], [0.4, 'sakura-shade', 0.5], [1, 'persimmon', 0]]} />
      </defs>

      <rect width={W} height={H} fill="url(#pt-sky)" />
      <PaintedSun id="pt-glow" cx={SUMMIT} cy={230} r={186} />
      <path className="ptg-haze" d={art.far} />
      <ellipse className="ptg-mist ptg-drift" cx="460" cy="700" rx="420" ry="46" filter="url(#mist-blur)" />

      <path className="ptg-mid" d={art.mountain} filter="url(#ink-rough)" />
      <path className="ptg-silhouette" d={art.shrine} filter="url(#ink-rough)" />
      <path className="ptg-pines" d={art.pines} />
      <path className="ptg-stair" d={stair} />
      <path className="ptg-steps" d={art.steps} />
      <ellipse className="ptg-mist ptg-drift ptg-drift--slow" cx="1240" cy="560" rx="340" ry="30" filter="url(#mist-blur)" />

      {/* the gates, far to near, each with a pair of lamps that light in turn up the mountain */}
      {art.gates.map(({ y, w, h }, i) => (
        <g key={i}>
          <path className="ptg-gate" d={torii(SUMMIT, y, w, h)} filter={i > 3 ? 'url(#ink-rough)' : undefined} />
          {[-1, 1].map((side) => {
            const cx = SUMMIT + side * (half(y) + 10 + w * 0.06);
            const rr = 4 + w * 0.025;
            return (
              <g key={side} className="ptg-lamp" style={{ '--i': 7 - i } as CSSProperties}>
                <circle cx={f(cx)} cy={f(y - rr * 2)} r={f(rr * 2)} fill="url(#pt-lamp)" />
                <circle className="ptg-lamp-flame" cx={f(cx)} cy={f(y - rr * 2)} r={f(rr)} />
              </g>
            );
          })}
        </g>
      ))}

      <g className="ptg-sway" style={origin(880, 830)}>
        <Clouds blooms={art.left.blooms} r={18} />
        <Wood limbs={art.left.limbs} blooms={art.left.blooms} />
      </g>
      <g className="ptg-sway ptg-sway--late" style={origin(1500, 800)}>
        <Clouds blooms={art.right.blooms} r={18} />
        <Wood limbs={art.right.limbs} blooms={art.right.blooms} />
      </g>
    </svg>
  );
}
