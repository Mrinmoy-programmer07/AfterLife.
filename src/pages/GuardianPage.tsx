import { useRef, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isContractConfigured } from '@/config/network';
import { actions } from '@/lib/contract';
import { ledgersToDuration } from '@/lib/format';
import { PHASE_LABEL } from '@/lib/protocolState';
import { useVault } from '@/hooks/useVault';
import { useTx } from '@/hooks/useTx';
import { useWallet } from '@/wallet/WalletProvider';
import { Address, Empty, Loading, Stat } from '@/components/ui';
import { ErrorState, OwnerLookup } from '@/components/vault-ui';
import { VaultTimer } from '@/components/VaultTimer';
import { ScrollPage } from '@/design/layout/ScrollPage';
import { ChapterHeading } from '@/design/type/ChapterHeading';
import { Sun, Mountains, Hill, Pagoda, Shrine, Lantern, InkEdge } from '@/design/scenery/Scenery';
import { LanternVigil } from '@/design/scenery/LanternVigil';
import { PaintedPlate } from '@/design/scenery/PaintedPlate';
import { SakuraBranch } from '@/design/sakura/SakuraBranch';
import { PetalField } from '@/design/sakura/PetalField';
import { Character } from '@/design/characters/Character';
import { InkLink } from '@/design/controls/InkButton';
import { useScene } from '@/design/motion/useScene';
import '@/styles/scroll/app-skin.css';
import '@/styles/scroll/guardian.css';

const SECTIONS = [
  { id: 'top', label: 'The guardian' },
  { id: 'watch', label: 'Keep watch over a vault' },
  { id: 'choose', label: 'Choose those you trust' },
];

/** A painted scene that pauses its petals and branches once it scrolls away. */
function Scene({ id, className, label, dusk, children }: { id: string; className: string; label: string; dusk?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return <section ref={ref} id={id} className={`gd-scene scene ${className}`} data-dusk={dusk || undefined} aria-labelledby={label}>{children}</section>;
}

// ---------------------------------------------------------------------------
// The painting: the owner receives a guardian at his shrine
// ---------------------------------------------------------------------------

function Hero() {
  return (
    <Scene id="top" className="gd-hero" label="guardian-head" dusk>
      <div className="gd-hero__stage">
        <div className="gd-hero__sun" data-depth="far" aria-hidden="true"><Sun /></div>
        <div className="gd-hero__ridge" data-depth="mid" aria-hidden="true"><Mountains seed={11} /></div>
        <div className="gd-hero__pagoda" data-depth="mid" aria-hidden="true"><Pagoda /></div>
        <div className="gd-hero__shrine" data-depth="mid" aria-hidden="true"><Shrine /></div>
        <div className="gd-hero__lantern gd-hero__lantern--near" data-depth="near" aria-hidden="true"><Lantern lit /></div>
        <div className="gd-hero__lantern gd-hero__lantern--far" data-depth="mid" aria-hidden="true"><Lantern lit /></div>
        <div className="gd-hero__owner" data-depth="near" data-step><Character pose="owner-stand" priority /></div>
        <div className="gd-hero__guardian" data-depth="near" data-step><Character pose="guardian-kneel" priority /></div>
        <div className="gd-hero__hill" data-depth="near" aria-hidden="true"><Hill crown={0.4} /></div>
        <SakuraBranch corner="tl" seed={17} bloom={0.36} className="gd-hero__branch gd-hero__branch--tl" />
        <SakuraBranch corner="tr" seed={23} bloom={0.34} className="gd-hero__branch gd-hero__branch--tr" />
        <PetalField count={24} seed={41} />
      </div>
      <div className="gd-hero__words">
        <p className="gd-hero__mark">Chapter II</p>
        <h1 id="guardian-head" className="gd-hero__title">The Guardian</h1>
        <p className="gd-hero__tag">Every legacy needs a protector.</p>
        <p className="gd-hero__body">Choose those you trust. Entrust them with the responsibility of protecting your legacy.</p>
        <a className="al-btn al-btn--brush gd-hero__cta" href="#watch">Become a guardian</a>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// The watch: the guardian's workflow, unchanged in what it reads and signs
// ---------------------------------------------------------------------------

function Watch({ owner, me }: { owner: string; me: string }) {
  const vault = useVault(owner);
  const { run, busy } = useTx();

  if (vault.loading) return <Loading rows={3} label="Loading the owner's vault" />;
  if (vault.error) return <ErrorState error={vault.error} onRetry={vault.refetch} />;
  if (!vault.registered || !vault.protocol) {
    return <Empty title="No vault at this address"><p>Check the address with the owner. It is their wallet address.</p></Empty>;
  }
  if (!vault.reading) return <Loading rows={2} label="Reading the ledger" />;

  const { protocol, reading, votes, guardians } = vault;
  const isGuardian = guardians.some((g) => g.wallet === me);
  const voted = votes.voters.includes(me);
  const can = isGuardian && reading.votingOpen && !voted && !protocol.isDead;

  const why = !isGuardian
    ? 'Your wallet is not one of this vault\u2019s guardians. You can watch, not vote.'
    : protocol.isDead
      ? 'Death has been declared. Your part is done.'
      : voted
        ? `Your vote is in. ${votes.required - votes.voters.length} more needed.`
        : !reading.votingOpen
          ? 'If the owner stays silent until the timer runs out, you can vote.'
          : 'The owner has been silent past their threshold.';

  return (
    <div className="gd-vault">
      <div className="gd-vault__head">
        <span className="al-state" data-state={reading.phase} role="status">{PHASE_LABEL[reading.phase]}</span>
        <h3 className="gd-vault__title">Watching <Address value={owner} /></h3>
      </div>
      <LanternVigil total={guardians.length} lit={votes.voters.length} required={votes.required} />
      <VaultTimer protocol={protocol} reading={reading} ledger={vault.ledger} role="guardian" />
      <dl className="stats">
        <Stat label="Silent for">{ledgersToDuration(reading.elapsed)}</Stat>
        <Stat label="Threshold">{ledgersToDuration(protocol.inactivityThresholdLedgers)}</Stat>
        <Stat label="Votes">{votes.voters.length} <small>of {votes.required}</small></Stat>
      </dl>
      <div className="meter" role="meter" aria-label="Share of the threshold passed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(reading.ratio * 100)}>
        <span style={{ transform: `scaleX(${reading.ratio})` }} />
      </div>
      <p className="gd-vault__why">{why}</p>
      {isGuardian && !protocol.isDead && (
        <button
          type="button" className="al-btn al-btn--brush" disabled={!can || busy !== null} aria-busy={busy === 'Confirm inactivity'}
          onClick={() => void run('Confirm inactivity', (c) => actions.confirmInactivity(c, owner))}
        >
          Confirm inactivity
        </button>
      )}
      <p className="gd-vault__note">
        State: {PHASE_LABEL[reading.phase]}. If the owner proves life, every vote in this round is cleared.
      </p>
    </div>
  );
}

/**
 * The guardian's vigil, painted: he kneels before a row of lit stone lanterns at the shrine.
 * It fills the watch until there is a real vault to show, then the live lanterns take over.
 */
function VigilScene() {
  return (
    <div className="gd-vigil al-ground" data-wipe aria-hidden="true">
      <div className="gd-vigil__sun" data-depth="far"><Sun /></div>
      <div className="gd-vigil__ridge"><Mountains seed={19} /></div>
      <div className="gd-vigil__shrine"><Shrine /></div>
      <div className="gd-vigil__lantern gd-vigil__lantern--1"><Lantern lit /></div>
      <div className="gd-vigil__lantern gd-vigil__lantern--2"><Lantern lit /></div>
      <div className="gd-vigil__lantern gd-vigil__lantern--3"><Lantern lit /></div>
      <div className="gd-vigil__hill"><Hill crown={0.5} /></div>
      <div className="gd-vigil__guardian" data-step><Character pose="guardian-kneel" decorative /></div>
      <PetalField count={10} seed={63} />
      <InkEdge className="gd-vigil__edge gd-vigil__edge--top" seed={41} />
      <InkEdge className="gd-vigil__edge gd-vigil__edge--bottom" seed={17} />
    </div>
  );
}

/** Connect, find the owner, then watch: the same gate, lookup and vault reads as before. */
function Console() {
  const { address, connect, connecting, disconnect } = useWallet();
  const [params, setParams] = useSearchParams();
  const owner = params.get('owner') ?? '';

  return (
    <div className="gd-console" data-idle={!address || !owner || undefined}>
      {(!address || !owner) && <VigilScene />}
      {!isContractConfigured && (
        <p className="gd-console__banner" role="alert">
          No contract is configured. Set VITE_CONTRACT_ID in .env (scripts/deploy.sh writes it), then restart the dev server.
        </p>
      )}
      {!address ? (
        <div className="gd-gate">
          <h3 className="gd-gate__title">Connect a wallet</h3>
          <p className="gd-gate__why">Guardians sign their vote with the wallet the owner listed. Connect it to watch a vault.</p>
          <button type="button" className="al-btn al-btn--brush" onClick={() => void connect()} aria-busy={connecting} disabled={connecting}>
            {connecting ? 'Opening wallets…' : 'Connect wallet'}
          </button>
        </div>
      ) : (
        <>
          <p className="gd-console__who">
            <span>Connected as <Address value={address} /></span>
            <button type="button" className="gd-console__off" onClick={() => void disconnect()}>Disconnect</button>
          </p>
          <OwnerLookup key={owner} initial={owner} onSubmit={(o) => setParams({ owner: o })} />
          {owner ? <Watch owner={owner} me={address} /> : (
            <Empty title="Whose vault are you guarding?">
              <p>Paste the owner&rsquo;s Stellar address. They can share this page&rsquo;s link with you once it is filled in.</p>
            </Empty>
          )}
        </>
      )}
    </div>
  );
}

const STEPS = [
  { n: '一', title: 'The owner names you', text: 'They add your wallet to their vault. Nobody can add themselves.' },
  { n: '二', title: 'Connect that wallet', text: 'Your vote is signed with it, so it must be the one they listed.' },
  { n: '三', title: 'Open their vault', text: 'Paste the owner\u2019s Stellar address, or open the link they sent you.' },
];

function KeepWatch() {
  return (
    <Scene id="watch" className="gd-watch al-paper" label="watch-head">
      <div className="al-wrap gd-watch__grid">
        <div className="gd-watch__intro">
          <ChapterHeading
            id="watch-head" kanji="守" mark="Your watch" title="Keep watch over a vault"
            voice="Watch my clock. If it runs out, say so on the ledger."
          />
          <ol className="gd-steps">
            {STEPS.map((s) => (
              <li key={s.title} className="gd-steps__step">
                <span className="gd-steps__n" lang="ja" aria-hidden="true">{s.n}</span>
                <h3 className="gd-steps__title">{s.title}</h3>
                <p className="gd-steps__text">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <Console />
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// For owners: who to choose, and where to name them
// ---------------------------------------------------------------------------

const RULES = [
  ['Up to ten', 'Name as many as ten guardians on one vault.'],
  ['A majority decides', '1 of 1, 2 of 3, 3 of 4. One voice is never enough when you have more.'],
  ['Only after your silence', 'The contract refuses a vote until your threshold has passed.'],
  ['One check-in clears them', 'Prove life and every vote in the round is wiped.'],
  ['They never hold the XLM', 'A guardian can vote, and nothing else. The funds stay in the contract.'],
];

function Choose() {
  return (
    <Scene id="choose" className="gd-choose al-ink" label="choose-head">
      <div className="gd-choose__stage" aria-hidden="true">
        <div className="gd-choose__sun" data-depth="far" data-wipe><Sun /></div>
        <div className="gd-choose__shrine" data-wipe><Shrine /></div>
        <div className="gd-choose__lantern"><Lantern lit /></div>
        <PetalField count={12} seed={52} />
      </div>
      <div className="al-wrap gd-choose__words">
        <ChapterHeading
          id="choose-head" kanji="信" mark="For owners" title="Choose those you trust"
          voice="I need someone I trust to protect what I leave behind."
        />
        <dl className="gd-rules">
          {RULES.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
        </dl>
        <InkLink to="/owner" look="paper">Name your guardians</InkLink>
      </div>
    </Scene>
  );
}

export default function GuardianPage() {
  return (
    <ScrollPage current="guardian" className="guardian" sections={SECTIONS}>
      <Hero />
      <KeepWatch />
      <PaintedPlate src="/art/plates/shrine-path.webp" w={1536} h={864} className="gd-plate" />
      <Choose />
    </ScrollPage>
  );
}
