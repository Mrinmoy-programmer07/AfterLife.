import { useEffect, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { glideTo } from './smooth';

/**
 * A link to a part further along the scroll travels there instead of jumping. One listener
 * on the page serves every such link (the hero's call, the section dots, the scroll cue), so
 * a new one needs nothing of its own.
 *
 * The address keeps the section's name, and focus moves to the section when it arrives so
 * the keyboard carries on from where the eye is.
 */
export function useAnchorScroll(root: RefObject<HTMLElement | null>) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const page = root.current;
    if (!page) return;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || !page.contains(link)) return;
      const id = decodeURIComponent(link.getAttribute('href')!.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      navigate({ pathname: location.pathname, search: location.search, hash: `#${id}` }, { replace: true });
      glideTo(target, () => {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
    };

    page.addEventListener('click', onClick);
    return () => page.removeEventListener('click', onClick);
  }, [root, navigate, location.pathname, location.search]);
}
