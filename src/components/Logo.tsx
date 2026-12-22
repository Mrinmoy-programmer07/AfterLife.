/** The mark: an hourglass with a keyhole in its lower bulb, inside an orbit. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className="logo-mark">
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(-24 32 32)" />
        <path d="M21 12h22M21 52h22M23 12c0 10 9 13 9 20s-9 10-9 20M41 12c0 10-9 13-9 20s9 10 9 20" />
      </g>
      <circle cx="32" cy="42" r="2.6" fill="currentColor" />
      <path d="M30.6 43.5h2.8l.9 4.5h-4.6z" fill="currentColor" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <LogoMark />
      <span>AfterLife</span>
    </span>
  );
}
