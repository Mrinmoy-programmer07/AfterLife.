import { CAST, type Pose } from './cast';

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

/** One member of the cast, as a transparent cut-out that sizes to its box's height. */
export function Character({ pose, className = '', decorative = false, priority = false, ink = false }: CharacterProps) {
  const c = CAST[pose];
  return (
    <img
      className={`cast cast--${pose}${ink ? ' cast--ink' : ''} ${className}`}
      src={c.src}
      width={c.w}
      height={c.h}
      alt={decorative ? '' : c.alt}
      // the hero picture paints with the page; others decode off the main thread
      decoding={priority ? 'auto' : 'async'}
      // React 18 has no fetchPriority prop yet; the lowercase attribute reaches the DOM as is
      {...(priority ? { fetchpriority: 'high' } : {})}
      loading={priority ? 'eager' : 'lazy'}
      draggable={false}
    />
  );
}
