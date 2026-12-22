import type { CSSProperties } from 'react';

/**
 * Small, quiet life laid over a painted backdrop: a sun that breathes, a bell's toll rippling
 * out, mist drifting through a valley, birds going home, dust turning in a beam of light, and
 * the light itself flickering. Each is placed in the painting's own percentages (x and y of
 * its width and height; sizes in its width), loops slowly, pauses when its scene is off
 * screen, and is still under reduced motion.
 */

type Spot = { x: number; y: number };
const at = ({ x, y }: Spot, extra?: Record<string, string | number>) => ({ left: `${x}%`, top: `${y}%`, ...extra }) as CSSProperties;

/** A warm glow over a painted sun, slowly breathing. */
export function Glow({ x, y, size }: Spot & { size: number }) {
  return <span className="amb amb-glow" style={at({ x, y }, { width: `${size}%` })} />;
}

/** Rings of sound from a temple bell: three ink rings spread and fade, then quiet, then again. */
export function Toll({ x, y, size }: Spot & { size: number }) {
  return (
    <span className="amb amb-toll" style={at({ x, y }, { width: `${size}%` })}>
      <i /><i /><i />
    </span>
  );
}

/** Two banks of mist drifting back and forth across a valley. */
export function Mist({ x, y, w, h }: Spot & { w: number; h: number }) {
  return (
    <span className="amb amb-mist" style={at({ x, y }, { width: `${w}%`, height: `${h}%` })}>
      <i /><i />
    </span>
  );
}

/** A few birds flying home across the sky, beating their wings. */
export function Birds({ x, y, count = 3 }: Spot & { count?: number }) {
  return (
    <span className="amb amb-birds" style={at({ x, y })}>
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} className="amb-bird" viewBox="0 0 24 10" style={{ '--i': i } as CSSProperties}>
          <path d="M1 7 Q6 1 12 6 Q18 1 23 7" />
        </svg>
      ))}
    </span>
  );
}

/** Dust turning in a shaft of light: motes rise, catch the light and fade. */
export function Motes({ x, y, w, h, count = 14, seed = 7 }: Spot & { w: number; h: number; count?: number; seed?: number }) {
  let s = seed;
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  return (
    <span className="amb amb-motes" style={at({ x, y }, { width: `${w}%`, height: `${h}%` })}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ left: `${rand() * 100}%`, top: `${rand() * 100}%`, '--d': `${7 + rand() * 6}s`, '--delay': `${-rand() * 12}s` } as CSSProperties} />
      ))}
    </span>
  );
}

/** Shafts of evening light falling through a doorway, brightening and dimming. */
export function Beams({ x, y, w, h }: Spot & { w: number; h: number }) {
  return (
    <span className="amb amb-beams" style={at({ x, y }, { width: `${w}%`, height: `${h}%` })}>
      <i /><i /><i />
    </span>
  );
}
