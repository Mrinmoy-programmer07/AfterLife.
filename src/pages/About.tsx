import { useRef, type ReactNode } from 'react';
import { config, explorerLink, isContractConfigured } from '@/config/network';
import { shortAddress } from '@/lib/format';
import { ScrollPage } from '@/design/layout/ScrollPage';
import { REPO } from '@/design/layout/SiteFooter';
import { ChapterHeading } from '@/design/type/ChapterHeading';
import { Sun, Mountains, Hill, Shrine, Torii, Lantern, Clouds } from '@/design/scenery/Scenery';
import { HangingScroll } from '@/design/scenery/HangingScroll';
import { SakuraTree } from '@/design/sakura/SakuraTree';
import { SakuraBranch } from '@/design/sakura/SakuraBranch';
import { PetalField } from '@/design/sakura/PetalField';
import { Character } from '@/design/characters/Character';
import { InkLink } from '@/design/controls/InkButton';
import { useScene } from '@/design/motion/useScene';
import '@/styles/scroll/about.css';

const SOURCE = `${REPO}/blob/main/contracts/afterlife/src/lib.rs`;

const SECTIONS = [
  { id: 'story', label: 'The story of AfterLife' },
  { id: 'quiet', label: 'What a silent wallet turns into' },
  { id: 'clock', label: 'Five states, one clock' },
  { id: 'people', label: 'Three people, one vault' },
  { id: 'limits', label: 'Guardians can vote but never touch the XLM' },
  { id: 'begin', label: 'What you need' },
];

/** A painted scene that pauses its petals and branches once it scrolls away. */
function Scene({ id, className, label, dusk, children }: { id: string; className: string; label: string; dusk?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return <section ref={ref} id={id} className={`ab-scene scene ${className}`} data-dusk={dusk || undefined} aria-labelledby={label}>{children}</section>;
}

// ---------------------------------------------------------------------------
// The opening: the owner before his shrine at sunset
// ---------------------------------------------------------------------------

function Opening() {
  return (
    <Scene id="story" className="ab-open" label="story-head" dusk>
      <div className="ab-open__stage" aria-hidden="true">
        <div className="ab-open__sun" data-depth="far"><Sun /></div>
        <div className="ab-open__ridge" data-depth="mid"><Mountains seed={5} /></div>
        <div className="ab-open__shrine" data-depth="mid"><Shrine /></div>
        <div className="ab-open__lantern ab-open__lantern--near" data-depth="near"><Lantern lit /></div>
        <div className="ab-open__lantern ab-open__lantern--far" data-depth="mid"><Lantern lit /></div>
        <div className="ab-open__tree" data-depth="mid"><SakuraTree seed={14} /></div>
        <div className="ab-open__owner" data-depth="near" data-step><Character pose="owner-stand" priority decorative /></div>
        <div className="ab-open__hill" data-depth="near"><Hill crown={0.45} /></div>
        <PetalField count={22} seed={21} />
      </div>
      <div className="ab-open__words">
        <p className="ab-open__mark">The story of AfterLife <span lang="ja">物語</span></p>
        <h1 id="story-head" className="ab-open__title">Every person leaves something behind.</h1>
        <p className="ab-open__turn">But not every legacy survives.</p>
        <p className="ab-open__lede">
          AfterLife is a dead man&rsquo;s switch for XLM on Stellar. You keep the vault and check in now and then.
          If you go quiet, the guardians you chose confirm it, and the people you named receive what you set aside.
        </p>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Chapter I: what happens to a wallet nobody can open
// ---------------------------------------------------------------------------

const CONTRAST = [
  { what: 'The keys', without: 'Your seed phrase goes with you.', with: 'Nothing to hand over. The contract holds the XLM.' },
  { what: 'Who decides', without: 'Nobody, or a court, months later.', with: 'Guardians you chose, by majority, after your threshold.' },
  { what: 'What heirs get', without: 'An address they can see and never open.', with: 'Their share, on the vesting schedule you set.' },
];

function Quiet() {
  return (
    <Scene id="quiet" className="ab-quiet al-ink" label="quiet-head">
      <div className="ab-quiet__dusk" aria-hidden="true">
        <div className="ab-quiet__sun" data-depth="far"><Sun ring={false} /></div>
        <div className="ab-quiet__ridge" data-wipe><Mountains seed={9} /></div>
      </div>
      <div className="al-wrap ab-quiet__grid">
        <ChapterHeading
          id="quiet-head" kanji="一" mark="Chapter I" title="What a silent wallet turns into"
          voice="If I go quiet, my wallet should not go quiet with me."
        />
        <ol className="ab-contrast">
          {CONTRAST.map((r) => (
            <li key={r.what} className="ab-contrast__row">
              <h3 className="ab-contrast__what">{r.what}</h3>
              <p className="ab-contrast__without"><span>Without a plan</span>{r.without}</p>
              <p className="ab-contrast__with"><span>With AfterLife</span>{r.with}</p>
            </li>
          ))}
        </ol>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Chapter II: the clock, as a path of stone lanterns lit one by one
// ---------------------------------------------------------------------------

const SCHEDULE = [
  { key: 'active', state: 'Active', when: 'The owner proves life', who: 'The owner, any time' },
  { key: 'warning', state: 'Warning', when: '70% of the threshold has passed', who: 'The owner, before it runs out' },
  { key: 'pending', state: 'Pending', when: 'A guardian confirms inactivity', who: 'The other guardians, until a majority' },
  { key: 'executing', state: 'Executing', when: 'A majority of guardians agree', who: 'Heirs claim; the owner may revive for 120 ledgers' },
  { key: 'completed', state: 'Completed', when: 'Every heir has claimed in full', who: 'Nobody' },
];

function Clock() {
  return (
    <Scene id="clock" className="ab-clock" label="clock-head">
      <div className="al-wrap">
        <div className="ab-clock__head">
          <ChapterHeading
            id="clock-head" kanji="二" mark="Chapter II" title="Five states, one clock"
            voice="My clock runs on the ledger. Every check-in winds it back to the start."
          />
          <div className="ab-clock__sun" aria-hidden="true"><Sun /></div>
        </div>
        <ol className="ab-path">
          {SCHEDULE.map((s, i) => (
            <li key={s.key} className="ab-path__stop" style={{ '--i': i } as React.CSSProperties}>
              <div className="ab-path__lantern" aria-hidden="true"><Lantern lit /></div>
              <h3 className="al-state ab-path__state" data-state={s.key}>{s.state}</h3>
              <p className="ab-path__when">{s.when}</p>
              <p className="ab-path__who"><span className="visually-hidden">Who acts: </span>{s.who}</p>
            </li>
          ))}
        </ol>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Chapter III: the owner holds out his sword to the people he named
// ---------------------------------------------------------------------------

const ROLES = [
  {
    name: 'The owner', to: '/owner',
    line: 'Funds the vault, lists guardians and heirs, and proves life before the threshold runs out.',
    facts: [['Threshold', 'from 2 minutes on testnet'], ['Guardians', 'up to 10'], ['Heirs', 'up to 20, shares in basis points']],
  },
  {
    name: 'The guardian', to: '/guardian',
    line: 'Can confirm inactivity only after the threshold passes, and never touches the funds.',
    facts: [['Majority', '1 of 1, 2 of 3, 3 of 4'], ['A heartbeat', 'clears every vote'], ['Funds', 'out of reach']],
  },
  {
    name: 'The beneficiary', to: '/beneficiary',
    line: 'Claims what has vested. Linear shares vest ledger by ledger; cliff shares pay out when the term ends.',
    facts: [['Fee', '10% of each claim'], ['Revival', 'the owner can undo it within 120 ledgers'], ['Claims', 'as often as you like']],
  },
];

function People() {
  return (
    <Scene id="people" className="ab-people al-paper" label="people-head">
      <SakuraBranch corner="tr" seed={31} bloom={0.45} className="ab-people__branch" />
      <div className="al-wrap">
        <div className="ab-people__lead">
          <figure className="ab-people__figure" data-step>
            <HangingScroll className="ab-people__scroll">
              <div className="ab-people__sun" aria-hidden="true"><Sun /></div>
              <SakuraBranch corner="tl" seed={12} bloom={0.4} className="ab-people__bough" />
              <div className="ab-people__owner"><Character pose="owner-stand" /></div>
            </HangingScroll>
          </figure>
          <ChapterHeading
            id="people-head" kanji="三" mark="Chapter III" title="Three people, one vault"
            voice="I keep the vault. My guardians watch the clock. My heirs receive what I set aside."
          />
        </div>
        <div className="ab-people__roles">
          {ROLES.map((r) => (
            <section key={r.name} className="ab-role" aria-label={r.name}>
              <h3 className="ab-role__name">{r.name}</h3>
              <p className="ab-role__line">{r.line}</p>
              <dl className="ab-role__facts">
                {r.facts.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Chapter IV: the guardians' one power, under the torii at dusk
// ---------------------------------------------------------------------------

function Limits() {
  return (
    <Scene id="limits" className="ab-limits al-ink" label="limits-head">
      <div className="ab-limits__stage" aria-hidden="true">
        <div className="ab-limits__sun" data-depth="far" data-wipe><Sun /></div>
        <div className="ab-limits__torii" data-depth="mid" data-wipe><Torii /></div>
        <Clouds className="ab-limits__cloud" />
        <PetalField count={14} seed={33} />
      </div>
      <div className="al-wrap ab-limits__words">
        <ChapterHeading
          id="limits-head" kanji="四" mark="Chapter IV" title="Guardians can vote but never touch the XLM"
          voice="They can say I am gone. They can never take a single coin."
        >
          <p className="ab-limits__text">
            A guardian&rsquo;s only power is a vote, and the contract refuses it until the owner&rsquo;s threshold has passed.
            A single proof of life clears every vote in the round.
          </p>
          <a className="al-link" href={SOURCE} target="_blank" rel="noreferrer">See confirm_inactivity in the source</a>
        </ChapterHeading>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Chapter V: what you need, and the first step
// ---------------------------------------------------------------------------

function Begin() {
  return (
    <Scene id="begin" className="ab-begin" label="begin-head">
      <div className="ab-begin__stage" aria-hidden="true">
        <div className="ab-begin__tree" data-depth="mid" data-wipe><SakuraTree seed={22} bloom={0.55} /></div>
        <div className="ab-begin__owner" data-step><Character pose="owner-stand" ink decorative /></div>
        <div className="ab-begin__hill"><Hill crown={0.6} /></div>
      </div>
      <div className="al-wrap ab-begin__words">
        <ChapterHeading
          id="begin-head" kanji="五" mark="Chapter V" title="What you need"
          voice="A wallet, some test XLM, and two minutes to try it."
        />
        <dl className="ab-needs">
          <div><dt>A Stellar wallet</dt><dd>Varial (formerly Freighter), Albedo, xBull or Lobstr</dd></div>
          <div>
            <dt>A funded account</dt>
            <dd>On testnet, <a className="al-link" href="https://developers.stellar.org/docs/learn/fundamentals/networks#friendbot" target="_blank" rel="noreferrer">Friendbot</a> sends free test XLM</dd>
          </div>
          <div>
            <dt>The contract</dt>
            <dd>
              {isContractConfigured
                ? <a className="al-link ab-needs__address" href={explorerLink.contract(config.contractId)} target="_blank" rel="noreferrer">{shortAddress(config.contractId, 8)}</a>
                : 'Not configured in this build'}
              {isContractConfigured && <> on Stellar {config.network === 'mainnet' ? 'mainnet' : 'testnet'}</>}
            </dd>
          </div>
          <div><dt>The fee</dt><dd>10% of each claim, paid to the platform treasury, and nothing else</dd></div>
        </dl>
        <div className="ab-begin__close">
          <p className="ab-begin__line">Try a two-minute threshold on testnet</p>
          <InkLink to="/owner">Begin your legacy</InkLink>
        </div>
      </div>
    </Scene>
  );
}

export default function About() {
  return (
    <ScrollPage current="about" className="about" sections={SECTIONS}>
      <Opening />
      <Quiet />
      <Clock />
      <People />
      <Limits />
      <Begin />
    </ScrollPage>
  );
}
