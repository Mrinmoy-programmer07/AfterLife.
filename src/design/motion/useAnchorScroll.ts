import { useEffect, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

gsap.registerPlugin(ScrollToPlugin);

/**
 * A link to a part further along the scroll travels there instead of jumping: the page
 * gathers speed, glides and settles on the section, a longer way taking a little longer.
 * One listener on the page serves every such link (the hero's call, the section dots, the
 * scroll cue), so a new one needs nothing of its own.
 *
 * The reader's own wheel or touch takes the scroll back at once. Under reduced motion the
 * link lands as it always did. Either way the address keeps the section's name, and focus
 * moves to the section so the keyboard carries on from where the eye is.
 */
export function useAnchorScroll(root: RefObject<HTMLElement | null>) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const page = root.current;
    if (!page) return;
    let tween: gsap.core.Tween | null = null;

    const arrive = (target: HTMLElement) => {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || !page.contains(link)) return;
      const id = decodeURIComponent(link.getAttribute('href')!.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();

      navigate({ pathname: location.pathname, search: location.search, hash: `#${id}` }, { replace: true });
      tween?.kill();

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY);
        arrive(target);
        return;
      }
      const distance = Math.abs(target.getBoundingClientRect().top);
      tween = gsap.to(window, {
        duration: gsap.utils.clamp(0.7, 1.6, 0.5 + distance / 2600),
        ease: 'power3.inOut',
        scrollTo: { y: target, autoKill: true },
        onComplete: () => arrive(target),
      });
    };

    page.addEventListener('click', onClick);
    return () => { page.removeEventListener('click', onClick); tween?.kill(); };
  }, [root, navigate, location.pathname, location.search]);
}
