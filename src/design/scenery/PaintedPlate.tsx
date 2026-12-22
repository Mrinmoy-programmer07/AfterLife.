import { useRef } from 'react';
import { useScene } from '../motion/useScene';
import { PetalField } from '../sakura/PetalField';

/**
 * A painted interlude between chapters, as in the reference scrolls' narrow bands: a full
 * painting seen through a wide strip, panning as the page scrolls, with petals blown across
 * it, melting into the scenes above and below through the seam mist. Scenery only, so it is
 * hidden from assistive tech.
 */
export function PaintedPlate({ src, w, h, className = '', petals = 14 }: { src: string; w: number; h: number; className?: string; petals?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref);
  return (
    <div ref={ref} className={`plate scene ${className}`} aria-hidden="true">
      <img className="plate__img" src={src} width={w} height={h} alt="" loading="lazy" decoding="async" draggable={false} />
      <PetalField count={petals} seed={w % 97} />
    </div>
  );
}
