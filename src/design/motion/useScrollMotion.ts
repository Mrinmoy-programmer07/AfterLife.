import { useEffect, type RefObject } from 'react';

/**
 * Drives the picture scroll's scroll motion by writing a few CSS variables; the styles in
 * motion.css turn them into movement. Nothing runs, and the variables stay unset, when the
 * reader asks for reduced motion.
 *
 * On each painted scene (.scene):
 *   --shift   px between the viewport's centre and the scene's: layers marked data-depth move by
 *             a share of it, so far things lag and near things lead (parallax)
 *   --leave   0 to 1 as the scene scrolls up and out: dusk gathers, the sun sinks
 *   --through 0 to 1 from the scene's top entering at the bottom to its bottom leaving at the
 *             top: a whole passage, for things that travel across a scene, like a setting sun
 * On each scene and each [data-wipe] or [data-step] element:
 *   --arrive  0 to 1 as it rises into view: paintings brush in, characters step forward
 * On the page:
 *   --v       scroll speed, -1 to 1, smoothed: petals swirl with it
 */
export function useScrollMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let cleanup = () => {};

    const start = () => {
      page.dataset.motion = '';
      const scenes = Array.from(page.querySelectorAll<HTMLElement>('.scene'));
      const wipes = Array.from(page.querySelectorAll<HTMLElement>('[data-wipe]'));
      const steps = Array.from(page.querySelectorAll<HTMLElement>('[data-step]'));
      let lastY = window.scrollY;
      let speed = 0;

      const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

      const paint = () => {
        frame = 0;
        const vh = window.innerHeight;
        for (const el of scenes) {
          const r = el.getBoundingClientRect();
          if (r.bottom < -vh || r.top > vh * 2) continue;
          const shift = clamp(vh / 2 - (r.top + r.height / 2), -vh, vh);
          el.style.setProperty('--shift', `${shift.toFixed(1)}px`);
          el.style.setProperty('--leave', clamp(-r.top / Math.max(r.height, 1), 0, 1).toFixed(3));
          el.style.setProperty('--arrive', clamp((vh - r.top) / (vh * 0.6), 0, 1).toFixed(3));
          el.style.setProperty('--through', clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(3));
        }
        for (const el of wipes) {
          // a painting brushes in over the first three quarters of its own height on screen
          const r = el.getBoundingClientRect();
          if (r.bottom < -vh || r.top > vh * 2) continue;
          el.style.setProperty('--arrive', clamp((vh - r.top) / (Math.min(r.height, vh) * 0.75), 0, 1).toFixed(3));
        }
        for (const el of steps) {
          // measured on the parent, so the step's own scale and lift never feed back into it
          const r = (el.parentElement ?? el).getBoundingClientRect();
          if (r.bottom < -vh || r.top > vh * 2) continue;
          el.style.setProperty('--arrive', clamp((vh - r.top) / (vh * 0.55), 0, 1).toFixed(3));
        }
        // speed eases back to rest after the reader stops, so petals settle rather than snap
        const y = window.scrollY;
        speed = speed * 0.86 + (y - lastY) * 0.14;
        lastY = y;
        page.style.setProperty('--v', clamp(speed / 36, -1, 1).toFixed(3));
        if (Math.abs(speed) > 0.05) frame = requestAnimationFrame(paint);
      };
      const request = () => { if (!frame) frame = requestAnimationFrame(paint); };

      paint();
      window.addEventListener('scroll', request, { passive: true });
      window.addEventListener('resize', request);
      cleanup = () => {
        window.removeEventListener('scroll', request);
        window.removeEventListener('resize', request);
        cancelAnimationFrame(frame);
        frame = 0;
        delete page.dataset.motion;
        page.style.removeProperty('--v');
        for (const el of [...scenes, ...wipes, ...steps]) ['--shift', '--leave', '--arrive', '--through'].forEach((p) => el.style.removeProperty(p));
      };
    };

    const sync = () => { cleanup(); cleanup = () => {}; if (!query.matches) start(); };
    sync();
    query.addEventListener('change', sync);
    return () => { query.removeEventListener('change', sync); cleanup(); };
  }, [root]);
}
