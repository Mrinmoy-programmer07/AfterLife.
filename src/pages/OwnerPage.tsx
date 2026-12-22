import { useRef, type ReactNode } from 'react';
import { isContractConfigured } from '@/config/network';
import type { Protocol } from '@/lib/types';
import { useWallet } from '@/wallet/WalletProvider';
import { useVault } from '@/hooks/useVault';
import { Address, Loading } from '@/components/ui';
import { ErrorState } from '@/components/vault-ui';
import { ScrollPage } from '@/design/layout/ScrollPage';
import { ChapterHeading } from '@/design/type/ChapterHeading';
import { Sun, Mountains, Hill, Pagoda, Shrine } from '@/design/scenery/Scenery';
import { SakuraBranch } from '@/design/sakura/SakuraBranch';
import { PetalField } from '@/design/sakura/PetalField';
import { Character } from '@/design/characters/Character';
import { useScene } from '@/design/motion/useScene';
import { RegisterPanel } from './owner/RegisterPanel';
import { ClockPanel } from './owner/ClockPanel';
import { VaultPanel } from './owner/VaultPanel';
import { GuardiansPanel } from './owner/GuardiansPanel';
import { BeneficiariesPanel } from './owner/BeneficiariesPanel';
import { ThresholdPanel } from './owner/ThresholdPanel';
import { ActivityPanel } from './owner/ActivityPanel';
import '@/styles/scroll/app-skin.css';
import '@/styles/scroll/owner.css';

/*
 * The owner's page, in the picture scroll. The workflow is the owner panels as they were:
 * the same wallet gate, vault reads, forms, checks and signed calls. Only where they sit and
 * how they look is new.
 */

const BASE = [
  { id: 'top', label: 'The owner' },
  { id: 'vault', label: 'Your vault' },
];
const MORE = [
  { id: 'circle', label: 'Guardians and heirs' },
  { id: 'record', label: 'Threshold and history' },
];

type Vault = ReturnType<typeof useVault>;

/** A painted scene that pauses its petals and branches once it scrolls away. */
function Scene({ id, className, label, dusk, children }: { id: string; className: string; label: string; dusk?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return <section ref={ref} id={id} className={`ow-scene scene ${className}`} data-dusk={dusk || undefined} aria-labelledby={label}>{children}</section>;
}

/** The painting: the owner alone on his hill before the sun, keeping his own clock. */
function Hero() {
  return (
    <Scene id="top" className="ow-hero" label="owner-head" dusk>
      <div className="ow-hero__stage">
        <div className="ow-hero__sun" data-depth="far" aria-hidden="true"><Sun /></div>
        <div className="ow-hero__ridge" data-depth="mid" aria-hidden="true"><Mountains seed={7} /></div>
        <div className="ow-hero__pagoda" data-depth="mid" aria-hidden="true"><Pagoda /></div>
        <div className="ow-hero__shrine" data-depth="mid" aria-hidden="true"><Shrine /></div>
        <div className="ow-hero__owner" data-depth="near" data-step><Character pose="owner-stand" priority /></div>
        <div className="ow-hero__hill" data-depth="near" aria-hidden="true"><Hill crown={0.45} /></div>
        <SakuraBranch corner="tr" seed={31} bloom={0.38} className="ow-hero__branch" />
        <PetalField count={22} seed={13} />
      </div>
      <div className="ow-hero__words">
        <p className="ow-hero__mark">Chapter I</p>
        <h1 id="owner-head" className="ow-hero__title">The Owner</h1>
        <p className="ow-hero__tag">Your vault. Your clock.</p>
        <p className="ow-hero__body">Lock XLM in a vault, name the people you trust, and check in now and then. If you fall silent, your heirs receive what you set aside.</p>
        <a className="al-btn al-btn--brush ow-hero__cta" href="#vault">Open your vault</a>
      </div>
    </Scene>
  );
}

/** Connect, then the clock and the vault, or the one form that creates a vault. */
function Desk({ vault }: { vault: Vault }) {
  const { address, connect, connecting, disconnect } = useWallet();
  let body: ReactNode;
  if (!address) {
    body = (
      <div className="ow-gate">
        <h3 className="ow-gate__title">Connect a wallet</h3>
        <p className="ow-gate__why">Your wallet address is your vault. Connect it to see the clock, the balance and your heirs.</p>
        <button type="button" className="al-btn al-btn--brush" onClick={() => void connect()} aria-busy={connecting} disabled={connecting}>
          {connecting ? 'Opening wallets…' : 'Connect wallet'}
        </button>
      </div>
    );
  } else if (vault.loading) body = <Loading rows={4} label="Loading your vault" />;
  else if (vault.error) body = <ErrorState error={vault.error} onRetry={vault.refetch} />;
  else if (!vault.registered || !vault.protocol) body = <div className="ow-sheet al-sheet al-paper"><RegisterPanel /></div>;
  else if (!vault.reading) body = <Loading rows={2} label="Reading the ledger" />;
  else {
    body = (
      <div className="owner__top">
        <ClockPanel protocol={vault.protocol} reading={vault.reading} votes={vault.votes} ledger={vault.ledger} />
        <div className="ow-sheet al-sheet al-paper">
          <VaultPanel protocol={vault.protocol} balance={vault.balance} guardianCount={vault.guardians.length} />
        </div>
      </div>
    );
  }

  return (
    <Scene id="vault" className="ow-desk al-paper" label="vault-head">
      <div className="al-wrap ow-stack">
        <ChapterHeading
          id="vault-head" kanji="時" mark="Your clock" title="Your vault"
          voice="Every proof of life starts my clock again."
        />
        {!isContractConfigured && (
          <p className="ow-banner" role="alert">
            No contract is configured. Set VITE_CONTRACT_ID in .env (scripts/deploy.sh writes it), then restart the dev server.
          </p>
        )}
        {address && (
          <p className="ow-who">
            <span>Connected as <Address value={address} /></span>
            <button type="button" className="ow-who__off" onClick={() => void disconnect()}>Disconnect</button>
          </p>
        )}
        {body}
      </div>
    </Scene>
  );
}

/** Who keeps watch and who inherits: the two lists and the forms that change them. */
function Circle({ vault, protocol }: { vault: Vault; protocol: Protocol }) {
  return (
    <Scene id="circle" className="ow-circle" label="circle-head">
      <div className="ow-circle__stage" aria-hidden="true">
        <div className="ow-circle__sun" data-depth="far"><Sun /></div>
        <PetalField count={10} seed={77} />
      </div>
      <div className="al-wrap ow-stack">
        <ChapterHeading
          id="circle-head" kanji="信" mark="Your circle" title="Guardians and heirs"
          voice="I name who keeps watch, and who receives what I leave."
        />
        <div className="ow-sheet al-sheet al-paper">
          <GuardiansPanel guardians={vault.guardians} votes={vault.votes} frozen={protocol.isDead} />
        </div>
        <div className="ow-sheet al-sheet al-paper">
          <BeneficiariesPanel protocol={protocol} beneficiaries={vault.beneficiaries} frozen={protocol.isDead} />
        </div>
      </div>
    </Scene>
  );
}

/** The threshold the guardians wait on, and the vault's own history on the ledger. */
function Record({ protocol, owner }: { protocol: Protocol; owner: string }) {
  return (
    <Scene id="record" className="ow-record al-ink" label="record-head">
      <div className="al-wrap ow-stack">
        <ChapterHeading
          id="record-head" kanji="記" mark="The record" title="Threshold and history"
          voice="How long I may fall silent, and everything I have signed."
        />
        <div className="ow-sheet al-sheet al-paper">
          <ThresholdPanel protocol={protocol} />
        </div>
        <div className="ow-sheet al-sheet al-paper">
          <ActivityPanel owner={owner} />
        </div>
      </div>
    </Scene>
  );
}

export default function OwnerPage() {
  const { address } = useWallet();
  const vault = useVault(address);
  const protocol = address && vault.registered && vault.reading ? vault.protocol : undefined;
  return (
    <ScrollPage current="owner" className="owner-page" sections={protocol ? [...BASE, ...MORE] : BASE}>
      <Hero />
      <Desk vault={vault} />
      {protocol && address && <Circle vault={vault} protocol={protocol} />}
      {protocol && address && <Record protocol={protocol} owner={address} />}
    </ScrollPage>
  );
}
