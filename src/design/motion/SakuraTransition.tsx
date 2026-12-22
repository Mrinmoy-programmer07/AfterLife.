import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { gsap } from 'gsap';
import { setTransitioning } from './gate';
import { jumpToTop } from './smooth';
import { seeded } from '../seeded';
import '@/styles/transition.css';

/**
 * The sakura page transition. When the reader moves to another page:
 *
 *   1. a gust: the petals already falling through the page are swept sideways
 *   2. a drift of petals blows in from the left and gathers across the screen
 *   3. the page sinks away behind a sheet of persimmon paper
 *   4. the next page is fetched, put in place at its top, and comes forward out of the paper
 *   5. the petals blow on and scatter off the right of the screen as the page settles
 *
 * Only the route changes: a hash or a search on the same page swaps without ceremony. Under
 * reduced motion the next page simply appears. The petals are drawn once and moved with
 * transforms and opacity only; nothing re-renders while they fly. A second click mid-flight
 * is honoured: the veil stays up and the latest page is the one that comes in.
 */
const PETAL = 'M0 9C-6.4 5 -7.4 -4 -2.4 -8.8L0 -6.8L2.4 -8.8C7.4 -4 6.4 5 0 9Z';
const COUNT = 54;

export function SakuraTransition({ preload, children }: {
  /** Fetch a page's code ahead of time, so it is ready when the paper lifts. */
  preload?: (pathname: string) => Promise<unknown> | undefined;
  children: (location: Location) => ReactNode;
}) {
  const location = useLocation();
  const [shown, setShown] = useState(location);
  const stage = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const latest = useRef(location);
  const phase = useRef<'idle' | 'out' | 'in'>('idle');
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const arrived = useRef<(() => void) | null>(null);

  const petals = useMemo(() => {
    const r = seeded(2207);
    return Array.from({ length: COUNT }, () => ({ s: 0.7 + r() * 1.1, deep: r() < 0.3, spin: r() * 360 }));
  }, []);

  // the swap has rendered; a page whose code is still settling shows a fallback for a moment,
  // so wait (a second at most) for its <main> before bringing it forward
  useLayoutEffect(() => {
    const go = arrived.current;
    arrived.current = null;
    if (!go) return;
    let frame = 0;
    const until = performance.now() + 1000;
    const check = () => {
      if (stage.current?.querySelector('main') || performance.now() > until) go();
      else frame = requestAnimationFrame(check);
    };
    check();
    return () => cancelAnimationFrame(frame);
  }, [shown]);

  useEffect(() => {
    latest.current = location;
    if (location.pathname === shown.pathname) {
      if (phase.current === 'idle' && location !== shown) setShown(location);
      return;
    }
    if (phase.current === 'out') return; // already leaving: the latest page is the one that comes in
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !stage.current || !veil.current || !field.current) {
      const go = () => { setShown(latest.current); jumpToTop(); };
      const ready = preload?.(location.pathname);
      if (ready) ready.then(go, go); else go();
      return;
    }
    leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  useEffect(() => () => { timeline.current?.kill(); setTransitioning(false); }, []);

  function nodes() {
    return Array.from(field.current!.children) as HTMLElement[];
  }

  /** Steps 1 to 3: the gust, the gathering petals and the page sinking behind the paper. */
  function leave() {
    phase.current = 'out';
    setTransitioning(true);
    timeline.current?.kill();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const r = seeded(Math.floor(performance.now()));
    const page = stage.current!.querySelector<HTMLElement>('.scroll-page');
    const main = stage.current!.querySelector<HTMLElement>('main');
    const cols = 9;
    const rows = Math.ceil(COUNT / cols);
    field.current!.hidden = false;

    const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
    tl.set(veil.current, { visibility: 'visible' });
    nodes().forEach((el, i) => {
      // each petal lands on its own cell of a loose grid, so the drift covers the whole screen
      const tx = ((i % cols) + 0.15 + r() * 0.7) * (vw / cols);
      const ty = (Math.floor(i / cols) + 0.15 + r() * 0.7) * (vh / rows);
      tl.fromTo(el,
        { x: -80 - r() * vw * 0.5, y: ty - vh * (0.15 + r() * 0.35), rotate: petals[i].spin, opacity: 0 },
        { x: tx, y: ty, rotate: petals[i].spin + 160 + r() * 260, opacity: 1, duration: 0.62 + r() * 0.2, ease: 'power2.out' },
        r() * 0.22);
    });
    const gust = page ? Array.from(page.querySelectorAll('.petals')) : [];
    if (gust.length) tl.to(gust, { '--v': -0.9, duration: 0.4, ease: 'power1.out' }, 0);
    if (main) tl.to(main, { scale: 1.035, transformOrigin: '50% 30%', duration: 0.6, ease: 'power2.in' }, 0.1);
    tl.to(stage.current, { opacity: 0, duration: 0.5, ease: 'power2.in' }, 0.18);
    tl.fromTo(veil.current, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power1.inOut' }, 0.22);
    timeline.current = tl;

    const ready = preload?.(latest.current.pathname) ?? Promise.resolve();
    Promise.all([tl.then(() => undefined), ready.catch(() => undefined)]).then(() => {
      if (timeline.current !== tl) return;
      phase.current = 'in';
      arrived.current = arrive;
      jumpToTop();
      setShown(latest.current);
    });
  }

  /** Steps 4 and 5: the next page comes forward and the petals blow on. */
  function arrive() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const r = seeded(Math.floor(performance.now()) + 7);
    const page = stage.current!.querySelector<HTMLElement>('.scroll-page');
    const main = stage.current!.querySelector<HTMLElement>('main');
    const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
    tl.to(stage.current, { opacity: 1, duration: 0.55, ease: 'power2.out' }, 0.05);
    if (main) tl.fromTo(main, { scale: 1.035, transformOrigin: '50% 30%' }, { scale: 1, duration: 0.85, ease: 'power3.out' }, 0);
    const gust = page ? Array.from(page.querySelectorAll('.petals')) : [];
    if (gust.length) tl.fromTo(gust, { '--v': -0.9 }, { '--v': 0, duration: 1.2, ease: 'power2.out' }, 0);
    tl.to(veil.current, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0.05);
    nodes().forEach((el) => {
      tl.to(el, {
        x: `+=${vw * (0.45 + r() * 0.55)}`, y: `+=${vh * (0.1 + r() * 0.45)}`,
        rotate: `+=${120 + r() * 300}`, opacity: 0, duration: 0.7 + r() * 0.35, ease: 'power1.in',
      }, r() * 0.2);
    });
    tl.add(() => {
      phase.current = 'idle';
      field.current!.hidden = true;
      gsap.set(veil.current, { visibility: 'hidden' });
      // a transform left on the page would pin its fixed and sticky parts to the wrong box
      gsap.set([stage.current, main, page].filter(Boolean), { clearProps: 'transform,transformOrigin,opacity' });
      if (gust.length) gsap.set(gust, { clearProps: '--v' });
      setTransitioning(false);
    });
    timeline.current = tl;
  }

  return (
    <>
      <div ref={stage} className="route-stage">{children(shown)}</div>
      <div className="sakura-gate" aria-hidden="true">
        <div ref={veil} className="sakura-gate__veil" />
        <div ref={field} className="sakura-gate__field" hidden>
          {petals.map((p, i) => (
            <svg key={i} className="sakura-gate__p" data-deep={p.deep || undefined} viewBox="-10 -10 20 20" style={{ width: `${(22 * p.s).toFixed(1)}px` }}>
              <path d={PETAL} />
            </svg>
          ))}
        </div>
      </div>
    </>
  );
}
