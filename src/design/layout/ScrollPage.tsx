import type { ReactNode } from 'react';
import { ArtDefs } from '../defs/ArtDefs';
import { SiteNav, type Place } from './SiteNav';
import { SiteFooter } from './SiteFooter';
import { SectionDots } from './SectionDots';
import '@/styles/scroll/tokens.css';
import '@/styles/scroll/base.css';
import '@/styles/scroll/components.css';
import '@/styles/scroll/scenery.css';

interface ScrollPageProps {
  current: Place;
  className?: string;
  /** The page's sections, for the index on the right edge. */
  sections?: { id: string; label: string }[];
  children: ReactNode;
}

/**
 * The frame of every picture-scroll page: the ink sprite, the nav laid over the first
 * painting, the page's own scenes, the footer and the section index.
 */
export function ScrollPage({ current, className = '', sections, children }: ScrollPageProps) {
  return (
    <div className={`scroll-page al-ground ${className}`} data-theme="scroll">
      <ArtDefs />
      <header className="scroll-page__header">
        <SiteNav current={current} />
      </header>
      <main id="main">{children}</main>
      <SiteFooter />
      {sections && <SectionDots sections={sections} />}
    </div>
  );
}
