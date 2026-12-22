import { useEffect, type RefObject } from 'react';

/**
 * Marks a painted scene while it is on screen (data-inview), so its ambient loops
 * pause when the reader has scrolled past it.
 */
export function useScene(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.dataset.inview = '';
      else delete el.dataset.inview;
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}
