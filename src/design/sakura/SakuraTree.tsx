import { useMemo } from 'react';
import { grow, Wood } from './SakuraBranch';

/**
 * A whole cherry tree: an ink trunk rising from the ground and splitting into limbs,
 * blossoms crowding the outer twigs. Its crown sways a little; the trunk stays put.
 */
export function SakuraTree({ seed = 3, className = '', bloom = 0.62 }: { seed?: number; className?: string; bloom?: number }) {
  const { limbs, blooms } = useMemo(() => grow(seed, bloom, [
    { start: [250, 540], angle: -1.62, length: 250, width: 42, depth: 3 },
    { start: [252, 430], angle: -2.45, length: 230, width: 22, depth: 2 },
    { start: [248, 400], angle: -0.62, length: 240, width: 22, depth: 2 },
  ], 24), [seed, bloom]);
  return (
    <svg className={`tree ${className}`} viewBox="0 0 500 540" aria-hidden="true" focusable="false">
      <g className="tree__crown"><Wood limbs={limbs} blooms={blooms} /></g>
    </svg>
  );
}
