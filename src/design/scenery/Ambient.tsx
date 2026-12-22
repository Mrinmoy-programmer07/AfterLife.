import type { CSSProperties } from 'react';

/**
 * Small, quiet life laid over a backdrop: birds going home. Each
 * is placed in the backdrop's own percentages (x and y of its width and height), loops slowly,
 * pauses when its scene is off screen, and is still under reduced motion.
 */

type Spot = { x: number; y: number };
const at = ({ x, y }: Spot, extra?: Record<string, string | number>) => ({ left: `${x}%`, top: `${y}%`, ...extra }) as CSSProperties;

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
