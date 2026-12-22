import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { whenSettled } from './gate';

gsap.registerPlugin(ScrollTrigger);

/**
 * Each chapter opening is written in as it comes into view, once, the way the scrolls are
 * inked: the kanji numeral is stamped, the chapter mark slides along its rule, the brush title
 * is drawn left to right in one stroke, and the owner's line settles under it.
 *
 * The words are on the page whole until this runs, so a reader without script, or who asks
 * for reduced motion, reads them at once. While a page transition still covers the screen the
 * entrances wait for it, so none of them plays out behind the paper. Transform, opacity and a
 * clip only; every property is cleared when its stroke is done.
 */
export function useReveals(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return;
    const mm = gsap.matchMedia();
    let cancel = () => {};

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const chapters = Array.from(page.querySelectorAll<HTMLElement>('.al-chapter'));
      const parts = (el: HTMLElement) => ({
        kanji: el.querySelector('.al-chapter__kanji'),
        mark: el.querySelector('.al-chapter__mark'),
        title: el.querySelector('.al-chapter__title'),
        voice: el.querySelector('.al-chapter__voice'),
      });
      // hidden before the first paint, so nothing shows and then vanishes
      for (const el of chapters) {
        const p = parts(el);
        gsap.set([p.kanji, p.mark, p.voice].filter(Boolean), { opacity: 0 });
        if (p.title) gsap.set(p.title, { clipPath: 'inset(-12% 100% -24% -4%)' });
      }
      cancel = whenSettled(() => {
        for (const el of chapters) {
          const p = parts(el);
          const tl = gsap.timeline({
            paused: true,
            defaults: { ease: 'power3.out' },
            onComplete: () => { gsap.set([p.kanji, p.mark, p.title, p.voice].filter(Boolean), { clearProps: 'opacity,transform,clipPath' }); },
          });
          if (p.kanji) tl.fromTo(p.kanji, { opacity: 0, scale: 1.3, rotate: -6 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.55 }, 0);
          if (p.mark) tl.fromTo(p.mark, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.5 }, 0.15);
          if (p.title) tl.to(p.title, { clipPath: 'inset(-12% -4% -24% -4%)', duration: 0.8, ease: 'power2.inOut' }, 0.22);
          if (p.voice) tl.fromTo(p.voice, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6 }, 0.6);
          ScrollTrigger.create({ trigger: el, start: 'top 84%', once: true, onEnter: () => tl.play() });
        }
        ScrollTrigger.refresh();
      });
      return () => cancel();
    });

    return () => { cancel(); mm.revert(); };
  }, [root]);
}
