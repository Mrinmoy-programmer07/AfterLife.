/**
 * The giant brush word behind the hero's character, and the page's h1.
 *
 * It is drawn as SVG text with a fixed length, so the brush capitals are pressed to
 * exactly the width the scene gives them, whatever the font's own spacing: tall and
 * condensed, as in the painting. Screen readers get the name once, as text.
 */
export function HeroWordmark({ id, className = '' }: { id?: string; className?: string }) {
  return (
    <h1 id={id} className={`al-hero-word ${className}`}>
      <span className="visually-hidden">AfterLife</span>
      <svg className="al-hero-word__name" viewBox="0 0 1000 260" aria-hidden="true" focusable="false">
        <text x="500" y="222" textAnchor="middle" textLength="988" lengthAdjust="spacingAndGlyphs" filter="url(#ink-word)">
          AFTERLIFE
        </text>
      </svg>
    </h1>
  );
}
