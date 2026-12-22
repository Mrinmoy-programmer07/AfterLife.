import { useRef, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { config, explorerLink, isContractConfigured } from '@/config/network';
import { useWallet } from '@/wallet/WalletProvider';
import { Address } from '@/components/ui';
import { ScrollPage } from '@/design/layout/ScrollPage';
import { REPO } from '@/design/layout/SiteFooter';
import { ChapterHeading } from '@/design/type/ChapterHeading';
import { Sun, Hill } from '@/design/scenery/Scenery';
import { HangingScroll } from '@/design/scenery/HangingScroll';
import { SakuraBranch } from '@/design/sakura/SakuraBranch';
import { PetalField } from '@/design/sakura/PetalField';
import { Character } from '@/design/characters/Character';
import type { Pose } from '@/design/characters/cast';
import { InkAnchor } from '@/design/controls/InkButton';
import { useScene } from '@/design/motion/useScene';
import '@/styles/scroll/app-skin.css';
import '@/styles/scroll/connect.css';

const FEEDBACK = 'https://forms.gle/PqcBEm5bqUFACZWr6';

const SECTIONS = [
  { id: 'top', label: 'Your story may end' },
  { id: 'part', label: 'Choose your part' },
  { id: 'write', label: 'Write to us' },
];

/** A painted scene that pauses its petals and branches once it scrolls away. */
function Scene({ id, className, label, dusk, children }: { id: string; className: string; label: string; dusk?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return <section ref={ref} id={id} className={`cn-scene scene ${className}`} data-dusk={dusk || undefined} aria-labelledby={label}>{children}</section>;
}

/**
 * The wallet, as the nav's Connect used to offer it: connect, then open the vault. Once
 * connected it says with which wallet, and leads straight on.
 */
function WalletAction() {
  const { address, connect, connecting, disconnect } = useWallet();
  const navigate = useNavigate();
  if (address) {
    return (
      <div className="cn-wallet">
        <Link className="al-btn al-btn--brush" to="/owner">Open your vault</Link>
        <p className="cn-wallet__who">
          Connected as <Address value={address} />.{' '}
          <button type="button" className="cn-wallet__off" onClick={() => void disconnect()}>Disconnect</button>
        </p>
      </div>
    );
  }
  return (
    <div className="cn-wallet">
      <button
        type="button" className="al-btn al-btn--brush" aria-busy={connecting || undefined} disabled={connecting}
        onClick={async () => { if (await connect()) navigate('/app'); }}
      >
        {connecting ? 'Opening wallets…' : 'Connect wallet'}
      </button>
      <a className="cn-wallet__next" href="#part">Choose your part first</a>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The last painting: the owner beneath the old cherry tree as the sun goes down
// ---------------------------------------------------------------------------

function Hero() {
  return (
    <Scene id="top" className="cn-hero" label="connect-head" dusk>
      <div className="cn-hero__stage">
        {/* the painting and the owner share one box, so he keeps his footing on the hill */}
        <div className="cn-hero__canvas" data-depth="near">
          <div className="cn-hero__drift">
            <img
              className="cn-hero__plate" src="/art/plates/dusk-tree.webp" width={1536} height={864} alt=""
              decoding="auto" {...{ fetchpriority: 'high' }} draggable={false}
            />
            <div className="cn-hero__owner"><Character pose="owner-stand" priority /></div>
          </div>
        </div>
        <PetalField count={16} seed={83} />
      </div>
      <div className="cn-hero__fade" aria-hidden="true" />
      <div className="cn-hero__words">
        <p className="cn-hero__mark">Epilogue</p>
        <h1 id="connect-head" className="cn-hero__title">
          <span className="cn-hero__end">Your story may end.</span>{' '}
          <span className="cn-hero__on">What you leave behind doesn&rsquo;t have to.</span>
        </h1>
        <WalletAction />
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Three parts in one story: the doors where a visitor picks their role
// ---------------------------------------------------------------------------

const PARTS: { to: string; pose: Pose; title: string; line: string; action: string }[] = [
  { to: '/owner', pose: 'owner-stand', title: 'I own a vault', line: 'Deposit XLM, choose guardians and heirs, and prove you are alive', action: 'Open my vault' },
  { to: '/guardian', pose: 'guardian-kneel', title: 'I guard someone\u2019s vault', line: 'Watch an owner\u2019s clock and confirm when they have gone quiet', action: 'Watch a vault' },
  { to: '/beneficiary', pose: 'successor-kneel', title: 'I was left something', line: 'See what is yours, how much has vested, and claim it', action: 'Check my share' },
];

function Part() {
  return (
    <Scene id="part" className="cn-part al-paper" label="part-head">
      <div className="al-wrap">
        <ChapterHeading
          id="part-head" kanji="結" mark="Your part" title="Choose your part"
          voice="Whoever you are in this story, it goes on through you."
        />
        <ul className="cn-doors">
          {PARTS.map((p, i) => (
            <li key={p.to} className="cn-doors__door" data-step>
              <Link to={p.to} className="cn-doors__link">
                <HangingScroll className={`cn-doors__scroll cn-doors__scroll--${p.pose}`}>
                  <div className="cn-doors__sun" aria-hidden="true"><Sun ring={false} /></div>
                  <SakuraBranch corner={i === 1 ? 'tr' : 'tl'} seed={30 + i * 7} bloom={0.38} className="cn-doors__bough" />
                  <div className="cn-doors__figure"><Character pose={p.pose} decorative /></div>
                </HangingScroll>
                <span className="cn-doors__title">{p.title}</span>
                <span className="cn-doors__line">{p.line}</span>
                <span className="cn-doors__action">{p.action}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Write to us: the feedback form and the open code, as the footer has always offered them
// ---------------------------------------------------------------------------

function Write() {
  return (
    <Scene id="write" className="cn-write al-ink" label="write-head">
      <div className="cn-write__stage" aria-hidden="true">
        <div className="cn-write__sun" data-depth="far" data-wipe><Sun /></div>
        <div className="cn-write__hill"><Hill crown={0.3} /></div>
        <PetalField count={10} seed={91} />
      </div>
      <div className="al-wrap cn-write__words">
        <ChapterHeading
          id="write-head" kanji="縁" mark="Stay in touch" title="Write to us"
          voice="Tell us what is missing. Every line of the contract is open to read."
        />
        <div className="cn-write__actions">
          <InkAnchor href={FEEDBACK} look="paper">Send feedback</InkAnchor>
          <ul className="cn-write__links">
            <li><a href={REPO} target="_blank" rel="noreferrer">Source on GitHub</a></li>
            {isContractConfigured && (
              <li><a href={explorerLink.contract(config.contractId)} target="_blank" rel="noreferrer">Contract on Stellar Expert</a></li>
            )}
          </ul>
        </div>
        <p className="cn-write__net">
          Running on Stellar {config.network === 'mainnet' ? 'mainnet' : 'testnet'}. Not audited: do not store real value.
        </p>
      </div>
    </Scene>
  );
}

export default function ConnectPage() {
  return (
    <ScrollPage current="connect" className="connect" sections={SECTIONS}>
      <Hero />
      <Part />
      <Write />
    </ScrollPage>
  );
}
