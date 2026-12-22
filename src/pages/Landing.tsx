import { useRef, useState, type KeyboardEvent } from 'react';
import { config, explorerLink, isContractConfigured } from '@/config/network';
import { shortAddress } from '@/lib/format';
import { ArtDefs } from '@/design/defs/ArtDefs';
import { Sun, Mountains, Hill, Clouds, Pagoda, InkEdge } from '@/design/scenery/Scenery';
import { SakuraBranch } from '@/design/sakura/SakuraBranch';
import { PetalField } from '@/design/sakura/PetalField';
import { Character } from '@/design/characters/Character';
import { HeroWordmark } from '@/design/type/HeroWordmark';
import { SiteNav } from '@/design/layout/SiteNav';
import { SiteFooter, REPO } from '@/design/layout/SiteFooter';
import { SectionDots } from '@/design/layout/SectionDots';
import { InkAnchor, InkLink } from '@/design/controls/InkButton';
import { useScene } from '@/design/motion/useScene';
import '@/styles/scroll/tokens.css';
import '@/styles/scroll/base.css';
import '@/styles/scroll/components.css';
import '@/styles/scroll/scenery.css';
import '@/styles/scroll/home.css';

const SOURCE = `${REPO}/blob/main/contracts/afterlife/src/lib.rs`;

const SECTIONS = [
  { id: 'top', label: 'AfterLife' },
  { id: 'about', label: 'About' },
  { id: 'roles', label: 'Three people, one vault' },
  { id: 'schedule', label: 'Five states, one clock' },
  { id: 'needs', label: 'What you need' },
];

// ---------------------------------------------------------------------------
// The hero: the home painting, rebuilt from its parts
// ---------------------------------------------------------------------------

function Hero() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return (
    <section ref={ref} id="top" className="hero scene" aria-labelledby="hero-word">
      <div className="hero__stage">
        <div className="hero__sun" aria-hidden="true"><Sun /></div>
        <HeroWordmark id="hero-word" className="hero__word" />

        <div className="hero__land" aria-hidden="true">
          <div className="hero__ridge hero__ridge--left"><Mountains seed={11} /></div>
          <div className="hero__ridge hero__ridge--right"><Mountains seed={3} /></div>
          <div className="hero__temple hero__temple--great"><Pagoda tiers={5} /></div>
          <div className="hero__temple hero__temple--hall"><Pagoda tiers={2} /></div>
          <div className="hero__temple hero__temple--small"><Pagoda tiers={3} /></div>
          <Clouds className="hero__cloud hero__cloud--left" />
          <Clouds className="hero__cloud hero__cloud--right" />
        </div>

        <div className="hero__owner"><Character pose="owner-stand" priority /></div>
        <div className="hero__hill" aria-hidden="true"><Hill crown={0.35} /></div>

        <SakuraBranch corner="tl" seed={7} bloom={0.36} className="hero__branch hero__branch--tl" />
        <SakuraBranch corner="tr" seed={12} bloom={0.55} className="hero__branch hero__branch--tr" />
        <SakuraBranch corner="tr" seed={19} bloom={0.5} className="hero__branch hero__branch--right" />
        <SakuraBranch corner="bl" seed={4} bloom={0.6} className="hero__branch hero__branch--bl" />
        <PetalField count={18} seed={8} />
        <InkEdge className="hero__edge" seed={5} />
      </div>

      <div className="hero__copy">
        <p className="hero__tag">A legacy is never meant to end.</p>
        <p className="hero__body">
          Some things are too valuable to disappear with time.<br />
          Protect what matters. Preserve what remains.
        </p>
        <svg className="hero__rule" viewBox="0 0 290 12" aria-hidden="true">
          <path d="M0 6H136M154 6H290" />
          <path className="hero__rule-seal" d="M145 0.5L150.5 6L145 11.5L139.5 6Z" />
        </svg>
      </div>

      <a className="hero__cue" href="#about">
        <svg className="hero__cue-ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="44" pathLength={100} strokeDasharray="78 22" transform="rotate(-50 50 50)" filter="url(#ink-rough)" />
        </svg>
        <span>Scroll to explore</span>
        <svg className="hero__cue-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2V14M3 9L8 14L13 9" /></svg>
      </a>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Below the painting: the facts the old home page carried, on the new paper
// ---------------------------------------------------------------------------

const CONTRAST = [
  { what: 'The keys', without: 'Your seed phrase goes with you.', with: 'Nothing to hand over. The contract holds the XLM.' },
  { what: 'Who decides', without: 'Nobody, or a court, months later.', with: 'Guardians you chose, by majority, after your threshold.' },
  { what: 'What heirs get', without: 'An address they can see and never open.', with: 'Their share, on the vesting schedule you set.' },
];

function About() {
  return (
    <section id="about" className="home-about al-ink" aria-labelledby="about-head">
      <InkEdge className="home-about__edge" />
      <div className="al-wrap home-about__grid">
        <div className="home-about__intro">
          <h2 id="about-head" className="al-heading">Inheritance for XLM, kept by a clock</h2>
          <p className="al-lede">Check in now and then. Go quiet, and your heirs claim.</p>
          <div className="home-actions">
            <InkLink to="/app" look="paper">Open the vault</InkLink>
            <a className="al-link" href={SOURCE} target="_blank" rel="noreferrer">Read the contract</a>
          </div>
        </div>
        <div className="home-about__table">
          <h3 className="home-about__sub">What a silent wallet turns into</h3>
          <div className="home-rows" role="table" aria-label="What a silent wallet turns into">
            <div role="row" className="home-rows__row home-rows__row--head">
              <span role="columnheader"><span className="visually-hidden">Question</span></span>
              <span role="columnheader">Without a plan</span>
              <span role="columnheader">With AfterLife</span>
            </div>
            {CONTRAST.map((r) => (
              <div role="row" className="home-rows__row" key={r.what}>
                <span role="rowheader" className="home-rows__what">{r.what}</span>
                <span role="cell" className="home-rows__without">{r.without}</span>
                <span role="cell">{r.with}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const ROLES = [
  {
    key: 'owner', tab: 'Owner', title: 'Deposit, name, check in', to: '/owner', go: 'Set up your vault',
    line: 'Fund the vault, list guardians and heirs, and prove life before the threshold runs out.',
    facts: [['Threshold', 'from 2 minutes on testnet'], ['Guardians', 'up to 10'], ['Heirs', 'up to 20, shares in basis points']],
  },
  {
    key: 'guardian', tab: 'Guardian', title: 'Watch the clock, vote when it runs out', to: '/guardian', go: 'Watch a vault',
    line: 'A guardian can confirm inactivity only after the threshold passes, and never touches the funds.',
    facts: [['Majority', '1 of 1, 2 of 3, 3 of 4'], ['A heartbeat', 'clears every vote'], ['Funds', 'out of reach']],
  },
  {
    key: 'beneficiary', tab: 'Beneficiary', title: 'Claim what has vested', to: '/beneficiary', go: 'Claim a share',
    line: 'Linear shares vest ledger by ledger. Cliff shares pay out all at once when the term ends.',
    facts: [['Fee', '10% of each claim'], ['Revival', 'the owner can undo it within 120 ledgers'], ['Claims', 'as often as you like']],
  },
] as const;

function Roles() {
  const [active, setActive] = useState(0);
  const select = (i: number) => {
    setActive(i);
    document.getElementById(`role-tab-${ROLES[i].key}`)?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') select((active + 1) % ROLES.length);
    if (e.key === 'ArrowLeft') select((active + ROLES.length - 1) % ROLES.length);
  };

  return (
    <section id="roles" className="home-roles" aria-labelledby="roles-head">
      <div className="al-wrap home-roles__grid">
        <div className="home-roles__head">
          <h2 id="roles-head" className="al-heading">Three people, one vault</h2>
          <div className="home-tabs" role="tablist" aria-label="Role" onKeyDown={onKey}>
            {ROLES.map((r, i) => (
              <button
                key={r.key} id={`role-tab-${r.key}`} type="button" role="tab" className="home-tab"
                aria-selected={i === active} aria-controls={`role-${r.key}`} tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
              >
                {r.tab}
              </button>
            ))}
          </div>
        </div>
        {ROLES.map((r, i) => (
          <div
            key={r.key} id={`role-${r.key}`} role="tabpanel" aria-labelledby={`role-tab-${r.key}`}
            hidden={i !== active} className="home-role al-sheet al-paper"
          >
            <h3 className="home-role__title">{r.title}</h3>
            <p className="home-role__line">{r.line}</p>
            <dl className="home-facts">
              {r.facts.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
            </dl>
            <InkLink to={r.to} look="brush">{r.go}</InkLink>
          </div>
        ))}
        <div className="home-roles__statement">
          <p>Guardians can vote but never touch the XLM</p>
          <a className="al-link" href={SOURCE} target="_blank" rel="noreferrer">See confirm_inactivity in the source</a>
        </div>
      </div>
    </section>
  );
}

const SCHEDULE: { key: string; state: string; when: string; who: string }[] = [
  { key: 'active', state: 'Active', when: 'The owner proves life', who: 'The owner, any time' },
  { key: 'warning', state: 'Warning', when: '70% of the threshold has passed', who: 'The owner, before it runs out' },
  { key: 'pending', state: 'Pending', when: 'A guardian confirms inactivity', who: 'The other guardians, until a majority' },
  { key: 'executing', state: 'Executing', when: 'A majority of guardians agree', who: 'Heirs claim; the owner may revive for 120 ledgers' },
  { key: 'completed', state: 'Completed', when: 'Every heir has claimed in full', who: 'Nobody' },
];

function Schedule() {
  return (
    <section id="schedule" className="home-schedule" aria-labelledby="schedule-head">
      <div className="al-wrap">
        <div className="al-sheet al-paper home-schedule__sheet">
          <h2 id="schedule-head" className="al-heading">Five states, one clock</h2>
          <div className="home-table-wrap">
            <table className="home-table">
              <thead><tr><th scope="col">State</th><th scope="col">Begins when</th><th scope="col">Who acts</th></tr></thead>
              <tbody>
                {SCHEDULE.map((s) => (
                  <tr key={s.key}>
                    <th scope="row"><span className="al-state" data-state={s.key}>{s.state}</span></th>
                    <td>{s.when}</td>
                    <td>{s.who}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

function Needs() {
  return (
    <section id="needs" className="home-needs" aria-labelledby="needs-head">
      <div className="al-wrap">
        <h2 id="needs-head" className="al-heading">What you need</h2>
        <dl className="home-index">
          <div><dt>A Stellar wallet</dt><dd>Freighter, Albedo, xBull or Lobstr</dd></div>
          <div>
            <dt>A funded account</dt>
            <dd>On testnet, <a className="al-link" href="https://developers.stellar.org/docs/learn/fundamentals/networks#friendbot" target="_blank" rel="noreferrer">Friendbot</a> sends free test XLM</dd>
          </div>
          <div>
            <dt>The contract</dt>
            <dd>
              {isContractConfigured
                ? <a className="al-link home-index__address" href={explorerLink.contract(config.contractId)} target="_blank" rel="noreferrer">{shortAddress(config.contractId, 8)}</a>
                : 'Not configured in this build'}
              {isContractConfigured && <> on Stellar {config.network === 'mainnet' ? 'mainnet' : 'testnet'}</>}
            </dd>
          </div>
          <div><dt>The fee</dt><dd>10% of each claim, paid to the platform treasury, and nothing else</dd></div>
        </dl>
        <div className="home-close">
          <p className="home-close__line">Try a two-minute threshold on testnet</p>
          <div className="home-actions">
            <InkLink to="/app">Open the vault</InkLink>
            <InkAnchor href={SOURCE}>Read the contract</InkAnchor>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="home al-ground" data-theme="scroll">
      <ArtDefs />
      <header className="home__header">
        <SiteNav current="home" />
      </header>
      <main id="main">
        <Hero />
        <About />
        <Roles />
        <Schedule />
        <Needs />
      </main>
      <SiteFooter />
      <SectionDots sections={SECTIONS} />
    </div>
  );
}
