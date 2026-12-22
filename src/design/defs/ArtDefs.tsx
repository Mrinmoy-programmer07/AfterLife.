const PETAL = 'M0 0C-5 -2 -6.6 -8.2 -2.3 -11.2L0 -9.5L2.3 -11.2C6.6 -8.2 5 -2 0 0Z';
const STAMENS = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * Math.PI * 2;
  return { x: Math.cos(a) * 4.1, y: Math.sin(a) * 4.1 };
});

/**
 * The page's one sprite sheet: ink filters and the sakura symbols every scene uses.
 * Rendered once, at the top of the shell.
 */
export function ArtDefs() {
  return (
    <svg className="al-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {/* a brush edge: the shape's outline wanders a few pixels */}
        <filter id="ink-rough" x="-6%" y="-10%" width="112%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {/* dry brush: ragged edges and long streaks where the ink ran thin */}
        <filter id="ink-dry" x="-6%" y="-14%" width="112%" height="128%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.24" numOctaves="2" seed="11" result="streak" />
          <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -11 6.45" result="mask" />
          <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="2" result="rough" />
          <feDisplacementMap in="SourceGraphic" in2="rough" scale="11" xChannelSelector="R" yChannelSelector="G" result="ragged" />
          <feComposite in="ragged" in2="mask" operator="in" />
        </filter>
        {/* the hero word: a loaded brush whose edges drag and whose long strokes run dry in streaks */}
        <filter id="ink-word" x="-4%" y="-10%" width="108%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.22" numOctaves="2" seed="7" result="streak" />
          <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -30 22.6" result="mask" />
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="3" result="rough" />
          <feDisplacementMap in="SourceGraphic" in2="rough" scale="8" xChannelSelector="R" yChannelSelector="G" result="ragged" />
          <feComposite in="ragged" in2="mask" operator="in" />
        </filter>
        {/* flecks inside the sun's disc */}
        <filter id="sun-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 -3 1.75" result="flecks" />
          <feComposite in="flecks" in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="mist-blur" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="14" />
        </filter>

        <symbol id="blossom" viewBox="-12 -12 24 24" overflow="visible">
          {[0, 72, 144, 216, 288].map((r) => (
            <path key={r} className="bl-petal" d={PETAL} transform={`rotate(${r})`} />
          ))}
          <circle className="bl-heart" r="2.6" />
          {STAMENS.map((s, i) => (
            <g key={i} className="bl-stamen">
              <line x1="0" y1="0" x2={s.x} y2={s.y} />
              <circle cx={s.x} cy={s.y} r="0.75" />
            </g>
          ))}
        </symbol>
        <symbol id="bud" viewBox="-6 -8 12 14" overflow="visible">
          <path className="bl-petal" d="M0 -6.5C3.6 -4.5 4 1 0 3.6C-4 1 -3.6 -4.5 0 -6.5Z" />
          <path className="bl-calyx" d="M-2.6 2.2L0 5.6L2.6 2.2C1 3.4 -1 3.4 -2.6 2.2Z" />
        </symbol>
        <symbol id="petal" viewBox="-10 -10 20 20" overflow="visible">
          <path className="fl-petal" d="M0 9C-6.4 5 -7.4 -4 -2.4 -8.8L0 -6.8L2.4 -8.8C7.4 -4 6.4 5 0 9Z" />
          <path className="fl-vein" d="M0 7.5C-.6 2 -.4 -2.5 0 -6" />
        </symbol>
      </defs>
    </svg>
  );
}
