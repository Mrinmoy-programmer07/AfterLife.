import { useEffect, type RefObject } from 'react';
import { gsap } from 'gsap';

/**
 * The picture scroll's scroll motion, one pass per frame on GSAP's ticker, just after the
 * smooth scroll has moved the page (smooth.ts). Nothing runs under reduced motion.
 *
 * Each painted scene (.scene) moves its own layers:
 *   [data-depth]   far things lag and near things lead as the scene crosses the screen (parallax);
 *                  a sakura branch leans in from the front, a painted plate pans in its frame
 *   [data-step]    a character steps forward and up as its place rises into view
 *   [data-wipe]    a painting brushes in behind a ragged ink edge
 *   [data-dusk]    a warm shadow gathers over the scene as it leaves
 *   .backdrop__drift  a backdrop settles from a slight zoom as its scene arrives
 * and the petal fields (.petals) lift and turn with the scroll's speed (--v).
 *
 * The work is kept small, because it runs on every frame of a scroll:
 * - positions are measured once, and again only when something changes size, never per frame;
 * - every value is written to the element that shows it (translate, scale, opacity, a mask's
 *   position), never as a variable on a parent that every descendant would recompute;
 * - a value is written only when it changes, and scenes off screen are skipped.
 */

const DEPTH: Record<string, number> = { far: 0.42, mid: 0.22, near: 0.06, front: -0.16 };
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

type Box = { top: number; h: number };
type Mover = { el: HTMLElement; depth: number; stepOf: HTMLElement | null; step: Box };
type Scene = { el: HTMLElement; box: Box; movers: Mover[]; dusk: HTMLElement | null; drift: HTMLElement[] };
type Wipe = { el: HTMLElement; box: Box };

export function useScrollMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cleanup = () => {};

    const start = () => {
      page.dataset.motion = '';
      const written = new Map<HTMLElement, Record<string, string>>();
      const lift = new Map<HTMLElement, number>(); // the translate this hook has put on an element
      const write = (el: HTMLElement, prop: string, value: string) => {
        let mine = written.get(el);
        if (!mine) written.set(el, (mine = {}));
        if (mine[prop] === value) return;
        mine[prop] = value;
        el.style.setProperty(prop, value);
      };

      // ---- what moves
      const scenes: Scene[] = Array.from(page.querySelectorAll<HTMLElement>('.scene')).map((el) => {
        let dusk: HTMLElement | null = null;
        if (el.hasAttribute('data-dusk')) {
          dusk = document.createElement('div');
          dusk.className = 'scene__dusk';
          dusk.setAttribute('aria-hidden', 'true');
          el.append(dusk);
        }
        return { el, box: { top: 0, h: 1 }, movers: [], dusk, drift: [] };
      });
      const sceneOf = (el: HTMLElement) => scenes.find((s) => s.el === el.parentElement?.closest('.scene')) ?? null;

      const loose: Mover[] = []; // steps outside any scene
      const seen = new Set<HTMLElement>();
      for (const el of page.querySelectorAll<HTMLElement>('[data-depth], [data-step], .scene .branch, .scene .plate__img')) {
        if (seen.has(el)) continue;
        seen.add(el);
        const scene = sceneOf(el);
        const depth = !scene ? 0
          : el.dataset.depth ? DEPTH[el.dataset.depth] ?? 0
          : el.classList.contains('branch') ? -0.16
          : el.classList.contains('plate__img') ? -0.18
          : 0;
        const stepOf = el.hasAttribute('data-step') ? el.parentElement ?? el : null;
        if (!depth && !stepOf) continue;
        const mover = { el, depth, stepOf, step: { top: 0, h: 1 } };
        if (scene) scene.movers.push(mover); else loose.push(mover);
      }
      for (const el of page.querySelectorAll<HTMLElement>('.backdrop__drift')) sceneOf(el)?.drift.push(el);
      const wipes: Wipe[] = Array.from(page.querySelectorAll<HTMLElement>('[data-wipe]')).map((el) => ({ el, box: { top: 0, h: 1 } }));
      const petals = Array.from(page.querySelectorAll<HTMLElement>('.petals'));

      // ---- where it is, in page coordinates, taken out of this hook's own lift
      let vh = window.innerHeight;
      const measure = () => {
        vh = window.innerHeight;
        const y = window.scrollY;
        const box = (el: HTMLElement): Box => {
          const r = el.getBoundingClientRect();
          return { top: r.top + y - (lift.get(el) ?? 0), h: Math.max(r.height, 1) };
        };
        for (const s of scenes) {
          s.box = box(s.el);
          for (const m of s.movers) if (m.stepOf) m.step = box(m.stepOf);
        }
        for (const m of loose) if (m.stepOf) m.step = box(m.stepOf);
        for (const w of wipes) w.box = box(w.el);
      };

      // ---- one frame
      let lastY = Number.NaN;
      let speed = 0;
      const move = (m: Mover, y: number, shift: number) => {
        let ty = shift * m.depth;
        if (m.stepOf) {
          const a = clamp((vh - (m.step.top - y)) / (vh * 0.55), 0, 1);
          ty += (1 - a) * 36;
          write(m.el, 'scale', (0.92 + 0.08 * a).toFixed(3));
          write(m.el, 'opacity', (0.25 + 0.75 * a).toFixed(3));
        }
        const t = Math.round(ty * 10) / 10;
        lift.set(m.el, t);
        write(m.el, 'translate', `0 ${t}px`);
      };
      const near = (top: number, h: number) => top + h >= -vh && top <= vh * 2;

      const frame = (force = false) => {
        const y = window.scrollY;
        if (!force && y === lastY && speed === 0) return;
        for (const s of scenes) {
          const top = s.box.top - y;
          if (!near(top, s.box.h)) continue;
          const shift = clamp(vh / 2 - (top + s.box.h / 2), -vh, vh);
          for (const m of s.movers) move(m, y, shift);
          if (s.dusk) write(s.dusk, 'opacity', clamp((-top / s.box.h) * 1.6, 0, 1).toFixed(3));
          if (s.drift.length) {
            const a = clamp((vh - top) / (vh * 0.6), 0, 1);
            for (const d of s.drift) write(d, 'scale', (1.07 - 0.07 * a).toFixed(3));
          }
        }
        for (const m of loose) if (near(m.step.top - y, m.step.h)) move(m, y, 0);
        for (const w of wipes) {
          const top = w.box.top - y;
          if (!near(top, w.box.h)) continue;
          const a = clamp((vh - top) / (Math.min(w.box.h, vh) * 0.75), 0, 1);
          const at = `${((1 - a) * 60).toFixed(2)}% 0px`;
          write(w.el, 'mask-position', at);
          write(w.el, '-webkit-mask-position', at);
        }
        // speed eases back to rest after the reader stops, so petals settle rather than snap
        speed = Number.isNaN(lastY) ? 0 : speed * 0.86 + (y - lastY) * 0.14;
        if (Math.abs(speed) < 0.05) speed = 0;
        lastY = y;
        const v = clamp(speed / 36, -1, 1).toFixed(2);
        for (const p of petals) write(p, '--v', v);
      };
      const tick = () => frame();

      const refresh = () => { measure(); frame(true); };
      refresh();
      gsap.ticker.add(tick);
      const sized = new ResizeObserver(refresh);
      sized.observe(page);
      for (const s of scenes) sized.observe(s.el);
      window.addEventListener('resize', refresh);

      cleanup = () => {
        gsap.ticker.remove(tick);
        sized.disconnect();
        window.removeEventListener('resize', refresh);
        delete page.dataset.motion;
        for (const s of scenes) s.dusk?.remove();
        for (const [el, props] of written) for (const p of Object.keys(props)) el.style.removeProperty(p);
      };
    };

    const sync = () => { cleanup(); cleanup = () => {}; if (!query.matches) start(); };
    sync();
    query.addEventListener('change', sync);
    return () => { query.removeEventListener('change', sync); cleanup(); };
  }, [root]);
}
