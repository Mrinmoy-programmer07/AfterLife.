import type { CSSProperties, ReactNode } from 'react';
import { LivingPicture, type Motion } from '../living/LivingPicture';

/**
 * A whole painting behind a scene's words: a picture (src), or a drawn scene passed as children
 * (Paintings.tsx), which stays sharp at any size. Given a motion, the picture lives: its own
 * pixels move where the motion marks them (LivingPicture). It fills the scene on wide screens
 * and becomes a band above the words on narrow ones. The painting keeps its own proportions inside a crop,
 * `focus` (0 to 1) choosing which part of its width the crop keeps, so anything laid over it
 * (the ambient life in Ambient.tsx) is placed in the painting's own percentages and stays on
 * its mark at any size. As the scene arrives the painting settles from a slight zoom, and it
 * pans a little as the page moves. Scenery only, so hidden from assistive tech.
 */
export function Backdrop({ src, w, h, focus = 1, motion, className = '', children }: {
  src?: string; w: number; h: number; focus?: number;
  /** How the picture's own pixels move; keep it a constant, not a fresh object. */
  motion?: Motion;
  className?: string; children?: ReactNode;
}) {
  const style = { '--ratio': w / h, '--focus': focus } as CSSProperties;
  return (
    <div className={`backdrop ${className}`} style={style} aria-hidden="true">
      <div className="backdrop__canvas">
        <div className="backdrop__drift">
          {src && motion && <LivingPicture className="backdrop__img" src={src} w={w} h={h} motion={motion} />}
          {src && !motion && <img className="backdrop__img" src={src} width={w} height={h} alt="" loading="lazy" decoding="async" draggable={false} />}
          {children}
        </div>
      </div>
    </div>
  );
}
