import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { LivingPicture, type Motion } from '../living/LivingPicture';

/** Scroll this many pixels for each pixel the strip moves, so each panel holds the screen a while. */
const PACE = 1.6;

/**
 * A strip of manga panels that the page turns sideways as you scroll. The section pins to the
 * screen while the strip slides past, and each panel is told how far it is from the middle of
 * the screen (--k: 0 in the middle, below 0 once past, above 0 still to come, about 1 at the
 * edge). Everything a panel does is scrubbed by that number in manga.css, never timed: its
 * frame is inked in, its picture brushes on, the camera pushes in, its light swells, its sound
 * lettering slams in at the centre and fades as it goes.
 *
 * Under reduced motion, or before scripts run, nothing pins: the intro and the panels sit on
 * the page as a plain spread, each panel fully drawn (--k 0).
 */
export function MangaStrip({ intro, children, className = '' }: { intro: ReactNode; children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const strip = track.current;
    if (!el || !strip) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let run = 0;
    let primed = false;
    let stop = () => {};
    const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

    const start = () => {
      el.dataset.pinned = '';
      const panels = Array.from(strip.querySelectorAll<HTMLElement>('[data-panel]'));

      const paint = () => {
        frame = 0;
        const vh = window.innerHeight;
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        // fetch every panel's picture as the section nears, so none is blank when it slides in
        if (!primed) { primed = true; strip.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; }); }
        const p = run > 0 ? clamp(-r.top / (run * PACE), 0, 1) : 0;
        strip.style.translate = `${(-p * run).toFixed(1)}px 0`;
        const mid = window.innerWidth / 2;
        const reach = Math.max(window.innerWidth * 0.62, 320);
        for (const panel of panels) {
          const b = panel.getBoundingClientRect();
          panel.style.setProperty('--k', clamp((b.left + b.width / 2 - mid) / reach, -1.6, 1.6).toFixed(3));
        }
      };
      const request = () => { if (!frame) frame = requestAnimationFrame(paint); };
      // how far the strip runs past the screen sets how long the section stays pinned
      const measure = () => {
        strip.style.translate = '';
        run = Math.max(0, strip.scrollWidth - el.clientWidth);
        el.style.setProperty('--run', `${(run * PACE).toFixed(0)}px`);
        paint();
      };

      const resize = new ResizeObserver(measure);
      resize.observe(strip);
      measure();
      window.addEventListener('scroll', request, { passive: true });
      window.addEventListener('resize', request);
      stop = () => {
        resize.disconnect();
        window.removeEventListener('scroll', request);
        window.removeEventListener('resize', request);
        cancelAnimationFrame(frame);
        frame = 0;
        delete el.dataset.pinned;
        el.style.removeProperty('--run');
        strip.style.translate = '';
        panels.forEach((panel) => panel.style.removeProperty('--k'));
      };
    };

    const apply = () => { stop(); stop = () => {}; if (!query.matches) start(); };
    apply();
    query.addEventListener('change', apply);
    return () => { query.removeEventListener('change', apply); stop(); };
  }, []);

  return (
    <div ref={root} className={`manga ${className}`}>
      <div className="manga__stage">
        <div ref={track} className="manga__track">
          <div className="manga__intro">{intro}</div>
          <ol className="manga__panels">{children}</ol>
        </div>
      </div>
    </div>
  );
}

/** A point in a panel, in percent of its width and height. */
type Spot = { x: number; y: number };
type Light = Spot & { r: number; tone: 'sun' | 'door' | 'moon' };
export type PanelEffect = 'rings' | 'lines' | 'dusk' | 'petals' | 'wind';

/**
 * One panel: a painted plate (alive, if given a motion) under its own light, an optional figure
 * stepping out of it (children), one effect, a sound in lettering, and a narration box carrying
 * the words.
 */
export function MangaPanel({ src, w, h, tilt = 0, motion, light, rays = false, effect, at, sfx, sfxAt, caption, captionAt = 'top', children }: {
  src: string; w: number; h: number; tilt?: number;
  /** How the painting's own pixels move (LivingPicture); keep it a constant, not a fresh object. */
  motion?: Motion;
  light?: Light; rays?: boolean;
  effect?: PanelEffect; at?: Spot;
  sfx?: string; sfxAt?: Spot;
  caption: ReactNode; captionAt?: 'top' | 'bottom';
  children?: ReactNode;
}) {
  const spot = (s: Spot | undefined): Record<string, string> => (s ? { '--x': `${s.x}%`, '--y': `${s.y}%` } : {});
  return (
    <li className="manga-panel" data-panel style={{ '--ratio': w / h, '--tilt': tilt } as CSSProperties}>
      <figure className="manga-panel__frame">
        <span className="manga-panel__shadow" aria-hidden="true" />
        <div className="manga-panel__art" aria-hidden="true">
          {motion
            ? <LivingPicture className="manga-panel__plate" src={src} w={w} h={h} motion={motion} />
            : <img className="manga-panel__plate" src={src} width={w} height={h} alt="" loading="lazy" draggable={false} />}
          {effect === 'dusk' && <span className="manga-fx manga-fx--dusk" />}
          {light && <span className={`manga-light manga-light--${light.tone}`} style={{ ...spot(light), '--r': `${light.r}%` } as CSSProperties} />}
          {rays && light && <span className="manga-rays" style={spot(light) as CSSProperties} />}
          {effect === 'lines' && <span className="manga-fx manga-fx--lines" style={spot(at) as CSSProperties} />}
          {effect === 'wind' && <span className="manga-fx manga-fx--wind" />}
          {effect === 'rings' && [0, 1, 2].map((i) => <span key={i} className="manga-ring" style={{ ...spot(at), '--i': i } as CSSProperties} />)}
          {children}
          {effect === 'petals' && Array.from({ length: 9 }, (_, i) => (
            <i key={i} className="manga-petal" style={{ left: `${8 + ((i * 37) % 84)}%`, '--d': `${7 + (i % 4) * 1.6}s`, '--delay': `${-i * 1.3}s` } as CSSProperties} />
          ))}
          <span className="manga-panel__tone" />
          {sfx && <span className="manga-sfx" style={spot(sfxAt) as CSSProperties}>{sfx}</span>}
        </div>
        <svg className="manga-panel__ink" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <rect x="0" y="0" width="100" height="100" pathLength={1} />
        </svg>
        <figcaption className={`manga-panel__caption manga-panel__caption--${captionAt}`}>{caption}</figcaption>
      </figure>
    </li>
  );
}
