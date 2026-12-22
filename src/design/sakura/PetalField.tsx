import { useMemo, type CSSProperties } from 'react';
import { seeded } from '../seeded';

/**
 * Sakura petals falling through a scene. Each petal falls and drifts on its own clock and
 * tumbles as it goes; with reduced motion they rest where they are, scattered on the paper.
 */
export function PetalField({ count = 16, seed = 5, className = '' }: { count?: number; seed?: number; className?: string }) {
  const petals = useMemo(() => {
    const r = seeded(seed * 131 + count);
    return Array.from({ length: count }, () => ({
      x: r() * 100,
      y: r() * 92,
      dur: 11 + r() * 11,
      delay: -r() * 22,
      s: 0.55 + r() * 0.95,
      drift: (r() * 2 - 0.45) * 16,
      turn: (r() < 0.5 ? -1 : 1) * (200 + r() * 340),
      tone: r() < 0.3,
      small: r() < 0.4,
    }));
  }, [count, seed]);

  return (
    <div className={`petals ${className}`} aria-hidden="true">
      {petals.map((p, i) => (
        <span
          key={i}
          className="petals__p"
          data-tone={p.tone ? 'deep' : undefined}
          data-small={p.small ? '' : undefined}
          style={{
            '--x': `${p.x.toFixed(2)}%`, '--y': `${p.y.toFixed(2)}%`, '--dur': `${p.dur.toFixed(1)}s`,
            '--delay': `${p.delay.toFixed(1)}s`, '--s': p.s.toFixed(2), '--drift': `${p.drift.toFixed(1)}vw`,
            '--turn': `${p.turn.toFixed(0)}deg`,
          } as CSSProperties}
        >
          <svg viewBox="-10 -10 20 20"><use href="#petal" /></svg>
        </span>
      ))}
    </div>
  );
}
