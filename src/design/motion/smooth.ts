import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * The scroll itself, smoothed: the wheel no longer steps the page but carries it, so the
 * scenes' parallax, the chapters being inked and the petals drifting all read as one long
 * movement. Lenis moves the page and GSAP's ticker drives Lenis, first in every frame, so
 * the scroll motion and ScrollTrigger that run after it on the same tick always see where
 * the page is now, never where it was a frame ago.
 *
 * Touch keeps the device's own scroll. Under reduced motion there is no Lenis at all and the
 * browser scrolls as it always does. Nested scrollers (a wallet list, a wide table) scroll
 * on their own.
 */
let lenis: Lenis | null = null;
const tick = (time: number) => lenis?.raf(time * 1000);

function start() {
  if (lenis) return;
  lenis = new Lenis({ autoRaf: false, lerp: 0.1, wheelMultiplier: 1, allowNestedScroll: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick, false, true);
  gsap.ticker.lagSmoothing(0);
}

function stop() {
  if (!lenis) return;
  gsap.ticker.remove(tick);
  gsap.ticker.lagSmoothing(500, 33);
  lenis.destroy();
  lenis = null;
}

/** Mount once at the root: smooth scrolling for as long as motion is welcome. */
export function useSmoothScroll() {
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => (query.matches ? stop() : start());
    sync();
    query.addEventListener('change', sync);
    return () => { query.removeEventListener('change', sync); stop(); };
  }, []);
}

/** Back to the top of a new page at once, whatever the page was still gliding towards. */
export function jumpToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
}

/**
 * Travel to an element: eased in and out, a longer way taking a little longer. Lands at
 * once when smoothing is off. The reader's own wheel takes the scroll back mid-way.
 */
export function glideTo(target: HTMLElement, done: () => void) {
  if (!lenis) {
    window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY);
    done();
    return;
  }
  // a position rather than the element, so the glide lands on the section's top edge exactly as
  // the unsmoothed jump does (Lenis would otherwise stop short by the page's scroll padding)
  const distance = target.getBoundingClientRect().top;
  lenis.scrollTo(window.scrollY + distance, {
    duration: gsap.utils.clamp(0.8, 1.8, 0.6 + Math.abs(distance) / 2600),
    easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    onComplete: done,
  });
}
