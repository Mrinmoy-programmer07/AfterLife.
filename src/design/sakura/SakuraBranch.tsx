import { useMemo } from 'react';
import { seeded } from '../seeded';

export type Pt = [number, number];
export interface Bloom { x: number; y: number; rot: number; s: number; bud: boolean }

/** A limb as one filled outline: a centre line offset both ways by its tapering width. */
function taper(pts: Pt[], ws: number[]): string {
  const left: Pt[] = [];
  const right: Pt[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const h = ws[i] / 2;
    left.push([p[0] + nx * h, p[1] + ny * h]);
    right.push([p[0] - nx * h, p[1] - ny * h]);
  });
  const ring = [...left, ...right.reverse()];
  return `M${ring.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
}

export interface LimbStart { start: Pt; angle: number; length: number; width: number; depth: number }

/**
 * Grows cherry wood from one or more starting limbs: forks, twigs, then flowers near the ends.
 * No limb climbs above the ceiling, so branches hang from their corner, clear of the nav.
 */
export function grow(seed: number, bloom: number, starts: LimbStart[], ceiling = 28) {
  const r = seeded(seed);
  const limbs: string[] = [];
  const blooms: Bloom[] = [];

  const limb = (start: Pt, angle: number, len: number, width: number, depth: number) => {
    const n = Math.max(3, Math.round(len / 15));
    const step = len / n;
    const pts: Pt[] = [start];
    const ws = [width];
    let a = angle;
    let p = start;
    for (let i = 1; i <= n; i++) {
      a += (r() - 0.5) * 0.55;
      if (p[1] + Math.sin(a) * step < ceiling) a = -a;
      p = [p[0] + Math.cos(a) * step, p[1] + Math.sin(a) * step];
      pts.push(p);
      const w = Math.max(0.9, width * (1 - (i / n) * 0.86));
      ws.push(w);
      if (depth > 0 && i > 1 && i < n - 1 && r() < 0.3) {
        const side = r() < 0.5 ? -1 : 1;
        limb(p, a + side * (0.45 + r() * 0.65), len * (0.28 + r() * 0.36), w * 0.72, depth - 1);
      }
      if (depth <= 1 && i > n * 0.25 && r() < bloom) {
        const k = 1 + Math.floor(r() * 2);
        for (let j = 0; j < k; j++) {
          blooms.push({ x: p[0] + (r() - 0.5) * 24, y: p[1] + (r() - 0.5) * 24, rot: r() * 72, s: 0.8 + r() * 0.65, bud: r() < 0.18 });
        }
      }
    }
    blooms.push({ x: p[0] + Math.cos(a) * 5, y: p[1] + Math.sin(a) * 5, rot: (a * 180) / Math.PI + 90, s: 0.9, bud: true });
    limbs.push(taper(pts, ws));
  };

  for (const l of starts) limb(l.start, l.angle, l.length, l.width, l.depth);
  // blossoms farther from the viewer first, so the near ones overlap them
  blooms.sort((m, n) => m.s - n.s);
  return { limbs, blooms };
}

interface BranchProps {
  /** Which corner the branch reaches in from. */
  corner: 'tl' | 'tr' | 'bl' | 'br';
  seed?: number;
  className?: string;
  bloom?: number;
}

/** A sakura branch drawn in sumi ink with pale blossoms, reaching in from a corner. */
export function SakuraBranch({ corner, seed = 7, className = '', bloom = 0.32 }: BranchProps) {
  const { limbs, blooms } = useMemo(() => grow(seed, bloom, [{ start: [-14, 40], angle: 0.32, length: 470, width: 20, depth: 2 }]), [seed, bloom]);
  return (
    <svg className={`branch branch--${corner} ${className}`} viewBox="0 0 560 360" aria-hidden="true" focusable="false">
      <g className="branch__sway"><Wood limbs={limbs} blooms={blooms} /></g>
    </svg>
  );
}

/** Cherry wood in sumi ink with its blossoms and buds, as grown by grow(). */
export function Wood({ limbs, blooms }: { limbs: string[]; blooms: Bloom[] }) {
  return (
    <>
      <g className="branch__wood">
        {limbs.map((d, i) => <path key={i} d={d} />)}
      </g>
      {blooms.map((b, i) => (
        <use
          key={i}
          href={b.bud ? '#bud' : '#blossom'}
          width={b.bud ? 12 : 24}
          height={b.bud ? 14 : 24}
          x={b.bud ? -6 : -12}
          y={b.bud ? -8 : -12}
          transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.rot.toFixed(0)}) scale(${b.s.toFixed(2)})`}
        />
      ))}
    </>
  );
}
