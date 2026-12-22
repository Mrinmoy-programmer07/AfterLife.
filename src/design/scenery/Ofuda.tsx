import type { CSSProperties, ReactNode } from 'react';

/**
 * A seal stamp (hanko): one kanji knocked out of a rough vermilion square. With `stamp`, it
 * presses down each time its scene comes into view (ofuda.css); `delay` staggers stamps.
 * Without scripting or under reduced motion it is simply there.
 */
export function Seal({ kanji, stamp = false, delay = 0, className = '' }: { kanji: string; stamp?: boolean; delay?: number; className?: string }) {
  return (
    <svg
      className={`seal ${stamp ? 'seal--stamp' : ''} ${className}`}
      style={{ '--stamp-delay': `${delay}ms` } as CSSProperties}
      viewBox="0 0 100 100" aria-hidden="true" focusable="false"
    >
      <g filter="url(#ink-rough)">
        <rect className="seal__ground" x="6" y="6" width="88" height="88" rx="7" />
        <text className="seal__kanji" x="50" y="52" textAnchor="middle" dominantBaseline="central" lang="ja">{kanji}</text>
      </g>
    </svg>
  );
}

/**
 * A paper talisman (ofuda) hung from a peg by a cord: washi with a double vermilion border and a
 * torn foot, swaying a little, its seal stamped in the corner. It carries a scene's words.
 */
export function Ofuda({ seal, children, className = '' }: { seal?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`ofuda ${className}`}>
      <span className="ofuda__cord" aria-hidden="true" />
      <div className="ofuda__paper">
        {children}
        {seal && <Seal kanji={seal} stamp delay={350} className="ofuda__seal" />}
      </div>
    </div>
  );
}
