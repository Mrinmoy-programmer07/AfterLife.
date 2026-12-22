import { useRef, type ReactNode } from 'react';
import { ArtDefs } from '../defs/ArtDefs';
import { SiteNav, type Place } from './SiteNav';
import { SiteFooter } from './SiteFooter';
import { SectionDots } from './SectionDots';
import { Seams } from './Seams';
import { useScrollMotion } from '../motion/useScrollMotion';
import { useReveals } from '../motion/useReveals';
import { useAnchorScroll } from '../motion/useAnchorScroll';
import '@/styles/scroll/tokens.css';
import '@/styles/scroll/base.css';
import '@/styles/scroll/components.css';
import '@/styles/scroll/scenery.css';
import '@/styles/scroll/ambient.css';
import '@/styles/scroll/paintings.css';
import '@/styles/scroll/living.css';
import '@/styles/scroll/seams.css';
import '@/styles/scroll/motion.css';

interface ScrollPageProps {
  current: Place;
  className?: string;
  /** The page's sections, for the index on the right edge. */
  sections?: { id: string; label: string }[];
  children: ReactNode;
}

/**
 * The frame of every picture-scroll page: the ink sprite, the nav laid over the first
 * painting, the page's own scenes joined by mist, the footer and the section index, the
 * scroll motion that moves them and the chapter openings written in as they arrive.
 */
export function ScrollPage({ current, className = '', sections, children }: ScrollPageProps) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollMotion(ref);
  useReveals(ref);
  useAnchorScroll(ref);
  return (
    <div ref={ref} className={`scroll-page al-ground ${className}`} data-theme="scroll">
      <ArtDefs />
      <header className="scroll-page__header">
        <SiteNav current={current} />
      </header>
      <main id="main">{children}</main>
      <SiteFooter />
      <Seams page={ref} />
      {sections && <SectionDots sections={sections} />}
    </div>
  );
}
