import { CAST, CAST_LIFE, type Pose } from './cast';
import { LivingPicture } from '../living/LivingPicture';

interface CharacterProps {
  pose: Pose;
  className?: string;
  /** Decorative when nearby text already says what the picture shows. */
  decorative?: boolean;
  /** The hero's character is the page's main picture: fetch it first. */
  priority?: boolean;
  /** The same figure as a flat sumi silhouette, for distant or closing scenes. */
  ink?: boolean;
}

/**
 * One member of the cast, as a transparent cut-out that sizes to its box's height. A figure
 * with life in CAST_LIFE (the owner's cape) moves through LivingPicture; an ink silhouette is
 * too far off to show it, and stays still.
 */
export function Character({ pose, className = '', decorative = false, priority = false, ink = false }: CharacterProps) {
  const c = CAST[pose];
  const life = ink ? undefined : CAST_LIFE[pose];
  const classes = `cast cast--${pose}${ink ? ' cast--ink' : ''} ${className}`;
  const alt = decorative ? '' : c.alt;
  if (life) return <LivingPicture className={classes} src={c.src} w={c.w} h={c.h} motion={life} alt={alt} natural eager={priority} />;
  return (
    <img
      className={classes}
      src={c.src}
      width={c.w}
      height={c.h}
      alt={alt}
      // the hero picture paints with the page; others decode off the main thread
      decoding={priority ? 'auto' : 'async'}
      // React 18 has no fetchPriority prop yet; the lowercase attribute reaches the DOM as is
      {...(priority ? { fetchpriority: 'high' } : {})}
      loading={priority ? 'eager' : 'lazy'}
      draggable={false}
    />
  );
}
