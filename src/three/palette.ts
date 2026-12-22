import { useMemo } from 'react';
import * as THREE from 'three';
import { oklchToLinear } from '@/lib/color';

export interface Palette {
  heat: THREE.Color[]; // 0 (cold) .. 6 (white heat)
  ink: THREE.Color;
  muted: THREE.Color;
  accent: THREE.Color;
  paper2: THREE.Color;
  paper3: THREE.Color;
  /** the hourglass frame: varnished wood and brass fittings */
  wood: THREE.Color;
  brass: THREE.Color;
}

function token(name: string): THREE.Color {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const lin = oklchToLinear(raw);
  const c = new THREE.Color();
  // setRGB takes the working (linear) colour space by default
  if (lin) c.setRGB(lin[0], lin[1], lin[2]);
  return c;
}

/** Reads the Kiln tokens once per mount. */
export function usePalette(): Palette {
  return useMemo(() => ({
    heat: [0, 1, 2, 3, 4, 5, 6].map((i) => token(`--heat-${i}`)),
    ink: token('--color-ink'),
    muted: token('--color-muted'),
    accent: token('--color-accent'),
    paper2: token('--color-paper-2'),
    paper3: token('--color-paper-3'),
    wood: token('--color-wood'),
    brass: token('--color-brass'),
  }), []);
}

/** Quality tier: fewer particles on small or low-core devices. */
export function lowPower(): boolean {
  if (typeof window === 'undefined') return true;
  const cores = navigator.hardwareConcurrency ?? 4;
  return cores <= 4 || window.matchMedia('(max-width: 40rem)').matches;
}
