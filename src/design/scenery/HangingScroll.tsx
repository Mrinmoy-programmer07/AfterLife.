import type { ReactNode } from 'react';

/**
 * A kakejiku: a painting mounted on cloth, hung from a cord, with a wooden roller at the
 * foot. Whatever it holds is painted on the persimmon ground, so a cut-out keeps the
 * colour it was cut against.
 */
export function HangingScroll({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`kake ${className}`}>
      <svg className="kake__cord" viewBox="0 0 120 40" aria-hidden="true" focusable="false">
        <path d="M8 38 L60 4 L112 38" />
      </svg>
      <div className="kake__rod" aria-hidden="true" />
      <div className="kake__mount">
        <div className="kake__painting al-ground">{children}</div>
      </div>
      <div className="kake__roller" aria-hidden="true" />
    </div>
  );
}
