import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useWallet } from '@/wallet/WalletProvider';
import { shortAddress } from '@/lib/format';
import { Wordmark } from '../brand/Wordmark';

export type Place = 'home' | 'about' | 'guardian' | 'beneficiary';

const PLACES: { key: Place; label: string; to: string }[] = [
  { key: 'home', label: 'Home', to: '/' },
  { key: 'about', label: 'About', to: '/about' },
  { key: 'guardian', label: 'Guardian', to: '/guardian' },
  { key: 'beneficiary', label: 'Beneficiary', to: '/beneficiary' },
];

/** The brush stroke under the current place. */
function Stroke() {
  return (
    <svg className="al-stroke" viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 6C30 2 70 3 118 4.5L117 8C80 6.5 40 7 3 9Z" fill="currentColor" filter="url(#ink-rough)" />
    </svg>
  );
}

function PlaceLink({ p, current, onGo }: { p: (typeof PLACES)[number]; current: Place; onGo?: () => void }) {
  const here = p.key === current;
  // a guardian and a beneficiary look at the same owner's vault: keep ?owner= between them
  const owner = new URLSearchParams(useLocation().search).get('owner');
  const to = owner && (p.key === 'guardian' || p.key === 'beneficiary') ? `${p.to}?owner=${encodeURIComponent(owner)}` : p.to;
  const common = { className: 'al-nav__link', 'aria-current': here ? ('page' as const) : undefined, onClick: onGo };
  return <Link to={to} {...common}>{p.label}{here && <Stroke />}</Link>;
}

/** Connect opens the wallet picker; once connected it shows the address and leads to the vault. */
function ConnectLink({ onGo }: { onGo?: () => void }) {
  const { address, connect, connecting } = useWallet();
  const navigate = useNavigate();
  if (address) {
    return (
      <Link to="/app" className="al-nav__link" onClick={onGo} aria-label={`Open the vault, connected as ${address}`}>
        {shortAddress(address)}
      </Link>
    );
  }
  return (
    <button
      type="button" className="al-nav__link" aria-busy={connecting || undefined}
      onClick={async () => { onGo?.(); if (await connect()) navigate('/app'); }}
    >
      {connecting ? 'Connecting' : 'Connect'}
    </button>
  );
}

/** The site's main navigation: crest and name, the four places and Connect; a menu on phones. */
export function SiteNav({ current }: { current: Place }) {
  const [open, setOpen] = useState(false);
  const sheetId = useId();
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <nav className="al-nav" aria-label="Main">
      <Wordmark />
      <ul className="al-nav__links">
        {PLACES.map((p) => <li key={p.key}><PlaceLink p={p} current={current} /></li>)}
        <li><ConnectLink /></li>
      </ul>
      <button
        ref={toggle} type="button" className="al-btn al-btn--brush al-btn--small al-menu al-nav__end"
        aria-expanded={open} aria-controls={sheetId} onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Close' : 'Menu'}
      </button>
      <div id={sheetId} className="al-nav__sheet al-paper" data-open={open || undefined}>
        {PLACES.map((p) => <PlaceLink key={p.key} p={p} current={current} onGo={close} />)}
        <ConnectLink onGo={close} />
      </div>
    </nav>
  );
}
