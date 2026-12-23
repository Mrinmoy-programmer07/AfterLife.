import { useRef, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { PROTOCOL, isContractConfigured } from '@/config/network';
import { actions } from '@/lib/contract';
import { bpsToPercent, formatXlm, ledgersToDuration } from '@/lib/format';
import { PHASE_LABEL } from '@/lib/protocolState';
import type { Beneficiary, ClaimInfo } from '@/lib/types';
import { useClaimInfo, useVault } from '@/hooks/useVault';
import { useTx } from '@/hooks/useTx';
import { useWallet } from '@/wallet/WalletProvider';
import { Address, Empty, Loading, Stat } from '@/components/ui';
import { ErrorState, OwnerLookup } from '@/components/vault-ui';
import { ScrollPage } from '@/design/layout/ScrollPage';
import { ChapterHeading } from '@/design/type/ChapterHeading';
import { Sun, Mountains, Hill, Pagoda, InkEdge } from '@/design/scenery/Scenery';
import { LegacyMeter } from '@/design/scenery/LegacyMeter';
import { PaintedPlate } from '@/design/scenery/PaintedPlate';
import { SakuraTree } from '@/design/sakura/SakuraTree';
import { PetalField } from '@/design/sakura/PetalField';
import { Character } from '@/design/characters/Character';
import { InkLink } from '@/design/controls/InkButton';
import { useScene } from '@/design/motion/useScene';
import '@/styles/scroll/app-skin.css';
import '@/styles/scroll/beneficiary.css';

const SECTIONS = [
  { id: 'top', label: 'The beneficiary' },
  { id: 'inherit', label: 'Discover your inheritance' },
  { id: 'legacy', label: 'Choose who receives your legacy' },
];

/** A painted scene that pauses its petals and branches once it scrolls away. */
function Scene({ id, className, label, dusk, children }: { id: string; className: string; label: string; dusk?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return <section ref={ref} id={id} className={`bf-scene scene ${className}`} data-dusk={dusk || undefined} aria-labelledby={label}>{children}</section>;
}

// ---------------------------------------------------------------------------
// The painting: the owner hands his sword to the one who comes after him
// ---------------------------------------------------------------------------

function Hero() {
  return (
    <Scene id="top" className="bf-hero" label="beneficiary-head" dusk>
      <div className="bf-hero__stage">
        <div className="bf-hero__sun" data-depth="far" aria-hidden="true"><Sun /></div>
        <div className="bf-hero__far" data-depth="far" aria-hidden="true"><Mountains seed={29} /></div>
        <div className="bf-hero__ridge" data-depth="mid" aria-hidden="true"><Mountains seed={7} /></div>
        <div className="bf-hero__pagoda" data-depth="mid" aria-hidden="true"><Pagoda tiers={3} /></div>
        <div className="bf-hero__tree" data-depth="mid" aria-hidden="true"><SakuraTree seed={31} bloom={0.82} /></div>
        <div className="bf-hero__owner" data-depth="near" data-step><Character pose="owner-stand" priority /></div>
        <div className="bf-hero__heir" data-depth="near" data-step><Character pose="successor-kneel" priority /></div>
        <div className="bf-hero__hill" data-depth="near" aria-hidden="true"><Hill crown={0.55} /></div>
        <PetalField count={27} seed={37} />
      </div>
      <div className="bf-hero__words">
        <p className="bf-hero__mark">Chapter III</p>
        <h1 id="beneficiary-head" className="bf-hero__title">The Beneficiary</h1>
        <p className="bf-hero__tag">The future deserves a place in your story.</p>
        <p className="bf-hero__body">Choose who will receive your legacy. Ensure that what you leave behind reaches the people who matter.</p>
        <a className="al-btn al-btn--brush bf-hero__cta" href="#inherit">Discover your inheritance</a>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// The inheritance: the heir's workflow, unchanged in what it reads and signs
// ---------------------------------------------------------------------------

const share = (part: bigint, whole: bigint) => (whole > 0n ? Number((part * 10_000n) / whole) / 10_000 : 0);
const fee = (amount: bigint) => (amount * BigInt(PROTOCOL.PLATFORM_FEE_BPS)) / 10_000n;

function vestingWords(b: Beneficiary) {
  return b.vestingType === 'Linear'
    ? `vests gradually over ${ledgersToDuration(b.vestingDurationLedgers)}`
    : `pays out in full ${ledgersToDuration(b.vestingDurationLedgers)} after death is declared`;
}

function Claim({ owner, info }: { owner: string; info: ClaimInfo }) {
  const { run, busy } = useTx();
  const cut = fee(info.claimable);
  return (
    <div className="claim">
      <dl className="stats">
        <Stat label="Your entitlement">{formatXlm(info.totalEntitlement)} <small>XLM</small></Stat>
        <Stat label="Vested">{formatXlm(info.vestedAmount)} <small>XLM</small></Stat>
        <Stat label="Claimed">{formatXlm(info.alreadyClaimed)} <small>XLM</small></Stat>
      </dl>
      <div className="claim__now">
        <p className="claim__head">
          <span className="figure claim__figure">{formatXlm(info.claimable, 7)} XLM</span>
          <span className="muted">claimable now</span>
        </p>
        {info.claimable > 0n ? (
          <p className="muted">
            You receive {formatXlm(info.claimable - cut, 7)} XLM. The 10% fee, {formatXlm(cut, 7)} XLM, goes to the platform treasury.
          </p>
        ) : (
          <p className="muted">
            {info.vestedAmount >= info.totalEntitlement && info.totalEntitlement > 0n ? 'You have claimed everything you were left.'
              : info.alreadyClaimed > 0n ? 'Nothing new has vested since your last claim.'
              : 'Nothing has vested yet.'}
          </p>
        )}
        <button
          type="button" className="al-btn al-btn--brush" disabled={info.claimable <= 0n || busy !== null} aria-busy={busy === 'Claim'}
          onClick={() => void run('Claim', (c) => actions.claim(c, owner))}
        >
          Claim {formatXlm(info.claimable - cut, 7)} XLM
        </button>
      </div>
    </div>
  );
}

function Inheritance({ owner, me }: { owner: string; me: string }) {
  const vault = useVault(owner);
  const dead = Boolean(vault.protocol?.isDead);
  const claim = useClaimInfo(owner, me, dead);

  if (vault.loading) return <Loading rows={3} label="Loading the owner's vault" />;
  if (vault.error) return <ErrorState error={vault.error} onRetry={vault.refetch} />;
  if (!vault.registered || !vault.protocol) {
    return <Empty title="No vault at this address"><p>Check the address with whoever told you about it. It is the owner&rsquo;s wallet address.</p></Empty>;
  }
  const mine = vault.beneficiaries.find((b) => b.wallet === me);
  if (!mine) {
    return <Empty title="Your wallet is not an heir of this vault"><p>Connect the wallet the owner listed, or check the owner&rsquo;s address.</p></Empty>;
  }
  if (!vault.reading) return <Loading rows={2} label="Reading the ledger" />;

  const info = claim.data;
  const vested = info ? share(info.vestedAmount, info.totalEntitlement) : 0;
  const claimed = info ? share(info.alreadyClaimed, info.totalEntitlement) : 0;
  const estimate = (vault.balance * BigInt(mine.allocationBps)) / 10_000n;

  return (
    <div className="bf-share">
      <div className="bf-share__head">
        <span className="al-state" data-state={vault.reading.phase} role="status">{PHASE_LABEL[vault.reading.phase]}</span>
        <h3 className="bf-share__title">Your share of <Address value={owner} /></h3>
      </div>
      <p className="bf-share__why">
        Listed as {mine.name}: {bpsToPercent(mine.allocationBps)} of the vault, which {vestingWords(mine)}.
      </p>
      <LegacyMeter vested={vested} claimed={claimed} flowing={dead && vested < 1} />

      {!dead && (
        <>
          <dl className="stats">
            <Stat label="At today's balance">{formatXlm(estimate)} <small>XLM</small></Stat>
            <Stat label="Owner silent for">{ledgersToDuration(vault.reading.elapsed)}</Stat>
          </dl>
          <p className="bf-share__note">
            The owner is alive. Your share is fixed from the balance on the day a majority of guardians declares them inactive.
          </p>
        </>
      )}

      {dead && (claim.isPending ? <Loading rows={2} label="Loading your claim" />
        : claim.error ? <ErrorState error={claim.error} onRetry={() => void claim.refetch()} />
        : info && <Claim owner={owner} info={info} />)}

      {dead && vault.reading.graceLeft > 0 && (
        <p className="bf-share__note">
          The owner can still revive the vault for {ledgersToDuration(vault.reading.graceLeft)}. What you have already claimed stays yours.
        </p>
      )}
    </div>
  );
}

/**
 * The heir under the cherry tree, open hands raised to the falling petals. It fills the
 * console until there is a share to show, then the live figures take over.
 */
function HeirScene() {
  return (
    <div className="bf-heirs al-ground" data-wipe aria-hidden="true">
      <div className="bf-heirs__sun" data-depth="far"><Sun /></div>
      <div className="bf-heirs__ridge"><Mountains seed={23} /></div>
      <div className="bf-heirs__tree"><SakuraTree seed={18} bloom={0.66} /></div>
      <div className="bf-heirs__hill"><Hill crown={0.35} /></div>
      <div className="bf-heirs__heir" data-step><Character pose="heir-receive" decorative /></div>
      <PetalField count={14} seed={71} />
      <InkEdge className="bf-heirs__edge bf-heirs__edge--top" seed={43} />
      <InkEdge className="bf-heirs__edge bf-heirs__edge--bottom" seed={19} />
    </div>
  );
}

/** Connect, find the owner, then read the share: the same gate, lookup and claim as before. */
function Console() {
  const { address, connect, connecting, disconnect } = useWallet();
  const [params, setParams] = useSearchParams();
  const owner = params.get('owner') ?? '';

  return (
    <div className="bf-console" data-idle={!address || !owner || undefined}>
      {(!address || !owner) && <HeirScene />}
      {!isContractConfigured && (
        <p className="bf-console__banner" role="alert">
          No contract is configured. Set VITE_CONTRACT_ID in .env (scripts/deploy.sh writes it), then restart the dev server.
        </p>
      )}
      {!address ? (
        <div className="bf-gate">
          <h3 className="bf-gate__title">Connect a wallet</h3>
          <p className="bf-gate__why">Claims are paid to the wallet the owner listed. Connect it to see what you were left.</p>
          <button type="button" className="al-btn al-btn--brush" onClick={() => void connect()} aria-busy={connecting} disabled={connecting}>
            {connecting ? 'Opening wallets…' : 'Connect wallet'}
          </button>
        </div>
      ) : (
        <>
          <p className="bf-console__who">
            <span>Connected as <Address value={address} /></span>
            <button type="button" className="bf-console__off" onClick={() => void disconnect()}>Disconnect</button>
          </p>
          <OwnerLookup key={owner} initial={owner} onSubmit={(o) => setParams({ owner: o })} />
          {owner ? <Inheritance owner={owner} me={address} /> : (
            <Empty title="Whose vault named you?">
              <p>Paste the owner&rsquo;s Stellar address to see your share, what has vested and what you can claim.</p>
            </Empty>
          )}
        </>
      )}
    </div>
  );
}

const STEPS = [
  { n: '一', title: 'The owner names you', text: 'They list your wallet and your share. Nobody can add themselves.' },
  { n: '二', title: 'Their guardians declare the silence', text: 'Nothing can be claimed while the owner is alive and checking in.' },
  { n: '三', title: 'Claim as it vests', text: 'Connect the wallet they listed and claim what has vested, as often as you like.' },
];

function Inherit() {
  return (
    <Scene id="inherit" className="bf-inherit al-paper" label="inherit-head">
      <div className="al-wrap bf-inherit__grid">
        <div className="bf-inherit__intro">
          <ChapterHeading
            id="inherit-head" kanji="継" mark="Your inheritance" title="Discover your inheritance"
            voice="What I built does not end with me. It goes on with you."
          />
          <ol className="bf-steps">
            {STEPS.map((s) => (
              <li key={s.title} className="bf-steps__step">
                <span className="bf-steps__n" lang="ja" aria-hidden="true">{s.n}</span>
                <h3 className="bf-steps__title">{s.title}</h3>
                <p className="bf-steps__text">{s.text}</p>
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
// For owners: how a legacy is divided, and where to name the heirs
// ---------------------------------------------------------------------------

const RULES = [
  [`Up to ${PROTOCOL.MAX_BENEFICIARIES} heirs`, 'Name each one by wallet and give them a share of the vault in percent.'],
  ['What you leave unallocated stays', 'Shares need not add up to the whole vault. The rest stays where it is.'],
  ['Gradually or all at once', 'A linear share vests over the period you set. A cliff share pays out in full once that period has passed.'],
  ['Fixed on the day of your silence', 'Each share is taken from the balance when a majority of your guardians declares you inactive.'],
  [`A ${PROTOCOL.PLATFORM_FEE_BPS / 100}% fee on each claim`, 'It goes to the platform treasury. Your heir receives the rest.'],
];

function Legacy() {
  return (
    <Scene id="legacy" className="bf-legacy al-ink" label="legacy-head">
      <div className="bf-legacy__stage" aria-hidden="true">
        <div className="bf-legacy__sun" data-depth="far" data-wipe><Sun /></div>
        <div className="bf-legacy__ridge" data-wipe><Mountains seed={41} /></div>
        <div className="bf-legacy__pagoda"><Pagoda /></div>
        <PetalField count={14} seed={58} />
      </div>
      <div className="al-wrap bf-legacy__words">
        <ChapterHeading
          id="legacy-head" kanji="遺" mark="For owners" title="Choose who receives your legacy"
          voice="My journey will end. Someone must carry it forward."
        />
        <dl className="bf-rules">
          {RULES.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
        </dl>
        <InkLink to="/owner" look="paper">Name your heirs</InkLink>
      </div>
    </Scene>
  );
}

export default function BeneficiaryPage() {
  return (
    <ScrollPage current="beneficiary" className="beneficiary" sections={SECTIONS}>
      <Hero />
      <Inherit />
      <PaintedPlate src="/art/plates/cherry-hill.webp" w={1536} h={864} className="bf-plate" />
      <Legacy />
    </ScrollPage>
  );
}
