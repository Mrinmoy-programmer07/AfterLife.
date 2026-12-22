import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { config, explorerLink, isContractConfigured } from '@/config/network';
import { shortAddress } from '@/lib/format';
import { Sun, Mountains, Hill, Clouds, Pagoda, Shrine, InkEdge } from '@/design/scenery/Scenery';
import { Backdrop } from '@/design/scenery/Backdrop';
import { Birds, Motes } from '@/design/scenery/Ambient';
import { BellScene, ToriiScene } from '@/design/scenery/Paintings';
import { Ofuda, Seal } from '@/design/scenery/Ofuda';
import { ChapterHeading } from '@/design/type/ChapterHeading';
import { SakuraBranch } from '@/design/sakura/SakuraBranch';
import { PetalField } from '@/design/sakura/PetalField';
import { Character } from '@/design/characters/Character';
import { HeroWordmark } from '@/design/type/HeroWordmark';
import { REPO } from '@/design/layout/SiteFooter';
import { ScrollPage } from '@/design/layout/ScrollPage';
import { InkAnchor, InkLink } from '@/design/controls/InkButton';
import { useScene } from '@/design/motion/useScene';
import '@/styles/scroll/home.css';

const SOURCE = `${REPO}/blob/main/contracts/afterlife/src/lib.rs`;

const SECTIONS = [
  { id: 'top', label: 'AfterLife' },
  { id: 'about', label: 'About' },
  { id: 'roles', label: 'Three people, one vault' },
  { id: 'vow', label: 'Guardians never touch the XLM' },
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
    <section ref={ref} id="top" className="hero scene" data-dusk aria-labelledby="hero-word">
      <div className="hero__stage">
        <div className="hero__sun" data-depth="far" aria-hidden="true"><Sun /></div>
        <HeroWordmark id="hero-word" className="hero__word" />

        <div className="hero__land" data-depth="mid" aria-hidden="true">
          <div className="hero__ridge hero__ridge--left"><Mountains seed={11} /></div>
          <div className="hero__ridge hero__ridge--right"><Mountains seed={3} /></div>
          <div className="hero__temple hero__temple--great"><Pagoda tiers={5} /></div>
          <div className="hero__temple hero__temple--hall"><Pagoda tiers={2} /></div>
          <div className="hero__temple hero__temple--small"><Pagoda tiers={3} /></div>
          <Clouds className="hero__cloud hero__cloud--left" />
          <Clouds className="hero__cloud hero__cloud--right" />
        </div>

        <div className="hero__owner" data-depth="near" data-step><Character pose="owner-stand" priority /></div>
        <div className="hero__hill" data-depth="near" aria-hidden="true"><Hill crown={0.35} /></div>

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
// Below the painting: each fact the old home page carried, now in a painting of its own
// ---------------------------------------------------------------------------

/** A painted scene that pauses its petals and ambient life once it scrolls away. */
function Scene({ id, className, label, dusk, style, children }: { id: string; className: string; label: string; dusk?: boolean; style?: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return <section ref={ref} id={id} className={`home-scene scene ${className}`} data-dusk={dusk || undefined} aria-labelledby={label} style={style}>{children}</section>;
}

const CONTRAST = [
  { what: 'The keys', without: 'Your seed phrase goes with you.', with: 'Nothing to hand over. The contract holds the XLM.' },
  { what: 'Who decides', without: 'Nobody, or a court, months later.', with: 'Guardians you chose, by majority, after your threshold.' },
  { what: 'What heirs get', without: 'An address they can see and never open.', with: 'Their share, on the vesting schedule you set.' },
];

/** The temple bell at dusk: the clock that keeps the vault, tolling. */
function About() {
  return (
    <Scene id="about" className="home-about al-ink" label="about-head">
      <InkEdge className="home-about__edge" />
      <Backdrop w={1600} h={900} focus={0.6} className="home-about__art">
        <BellScene />
        <Birds x={44} y={12} />
      </Backdrop>
      <PetalField count={10} seed={21} />
      <div className="al-wrap home-words">
        <ChapterHeading
          id="about-head" kanji="鐘" mark="The vault" title="Inheritance for XLM, kept by a clock"
          voice="Check in now and then. Go quiet, and your heirs claim."
        />
        <div className="home-actions">
          <InkLink to="/app" look="paper">Open the vault</InkLink>
          <a className="al-link" href={SOURCE} target="_blank" rel="noreferrer">Read the contract</a>
        </div>
        <div className="home-about__table" data-wipe>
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
    </Scene>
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

/**
 * The three of them on one hill at sunset: choosing a part brings that figure into colour
 * and moves the sun behind them; the other two fall back into ink.
 */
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
  const who = ROLES[active].key;

  return (
    <Scene id="roles" className="home-roles" label="roles-head" dusk>
      <div className="home-roles__stage" data-active={who} aria-hidden="true">
        <div className="home-roles__sun" data-depth="far"><Sun /></div>
        <div className="home-roles__ridge" data-depth="mid"><Mountains seed={17} /></div>
        <div className="home-roles__shrine" data-depth="mid"><Shrine /></div>
        <div className="home-roles__who home-roles__who--beneficiary" data-on={who === 'beneficiary' || undefined} data-depth="near" data-step><Character pose="successor-kneel" decorative /></div>
        <div className="home-roles__who home-roles__who--owner" data-on={who === 'owner' || undefined} data-depth="near" data-step><Character pose="owner-stand" decorative /></div>
        <div className="home-roles__who home-roles__who--guardian" data-on={who === 'guardian' || undefined} data-depth="near" data-step><Character pose="guardian-kneel" decorative /></div>
        <div className="home-roles__hill" data-depth="near"><Hill crown={0.45} /></div>
        <SakuraBranch corner="tr" seed={27} bloom={0.42} className="home-roles__branch" />
        <PetalField count={14} seed={33} />
      </div>
      <div className="al-wrap home-roles__words">
        <ChapterHeading
          id="roles-head" kanji="三" mark="The people" title="Three people, one vault"
          voice="I keep the vault. My guardians watch the clock. My heirs receive what I set aside."
        />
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
        {ROLES.map((r, i) => (
          <div key={r.key} id={`role-${r.key}`} role="tabpanel" aria-labelledby={`role-tab-${r.key}`} hidden={i !== active} className="home-role">
            <h3 className="home-role__title">{r.title}</h3>
            <p className="home-role__line">{r.line}</p>
            <dl className="home-facts">
              {r.facts.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
            </dl>
            <InkLink to={r.to} look="ink">{r.go}</InkLink>
          </div>
        ))}
      </div>
    </Scene>
  );
}

/** The guardian kneels before the sealed treasure and never lays a hand on it. */
/**
 * The seal: a shrine hall at sunset, built in layers so each part can live on its own. The
 * chest, bound and sealed, rests on its dais; the guardian kneels beside it and never touches
 * it. The light through the doors breathes, the lantern flickers, dust turns in the beams, the
 * blade catches the light, and a seal stamps onto the chest as the scene arrives. The words hang
 * on a paper talisman on the dark wall.
 */
function Vow() {
  return (
    <Scene id="vow" className="home-vow al-ink" label="vow-head">
      <Backdrop src="/art/plates/seal-hall.webp" w={1536} h={864} focus={0.5} className="home-vow__art">
        <span className="home-vow__sun" />
        <span className="home-vow__lamp" />
        <Birds x={63} y={13} />
        <span className="home-vow__aura" />
        <span className="home-vow__shadow home-vow__shadow--chest" />
        <span className="home-vow__shadow home-vow__shadow--guardian" />
        <div className="home-vow__chest" data-step>
          <img src="/art/characters/sealed-chest.webp" width={1023} height={805} alt="" loading="lazy" decoding="async" draggable={false} />
          <Seal kanji="封" stamp delay={1100} className="home-vow__chest-seal" />
        </div>
        {/* the light from the doors falls across the chest; the guardian kneels in front of it */}
        <svg className="home-vow__beams" viewBox="0 0 1536 864" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M900 590H1290L1160 110H980Z" />
          <path d="M740 612H872L330 864H30Z" />
          <path d="M1228 612H1318L1536 864H1350Z" />
        </svg>
        <Motes x={56} y={24} w={28} h={48} seed={5} />
        <div className="home-vow__guardian" data-step>
          <img src="/art/characters/guardian-watch.webp" width={1149} height={960} alt="" loading="lazy" decoding="async" draggable={false} />
          <span className="home-vow__glint" />
        </div>
      </Backdrop>
      <PetalField count={8} seed={47} />
      <div className="al-wrap home-words">
        <Ofuda seal="封">
          <ChapterHeading
            id="vow-head" kanji="封" mark="The seal" title="Guardians can vote but never touch the XLM"
            voice="They can say I am gone. They can never take a single coin."
          />
          <a className="al-link" href={SOURCE} target="_blank" rel="noreferrer">See confirm_inactivity in the source</a>
        </Ofuda>
      </div>
    </Scene>
  );
}

const SCHEDULE: { key: string; state: string; when: string; who: string }[] = [
  { key: 'active', state: 'Active', when: 'The owner proves life', who: 'The owner, any time' },
  { key: 'warning', state: 'Warning', when: '70% of the threshold has passed', who: 'The owner, before it runs out' },
  { key: 'pending', state: 'Pending', when: 'A guardian confirms inactivity', who: 'The other guardians, until a majority' },
  { key: 'executing', state: 'Executing', when: 'A majority of guardians agree', who: 'Heirs claim; the owner may revive for 120 ledgers' },
  { key: 'completed', state: 'Completed', when: 'Every heir has claimed in full', who: 'Nobody' },
];

/**
 * The clock as a day: the sun crosses the sky as the page scrolls, from the owner's morning
 * to the night when every heir has claimed, and each state lights as the sun reaches it.
 */
function Schedule() {
  return (
    <Scene id="schedule" className="home-clock" label="schedule-head">
      <div className="al-wrap">
        <ChapterHeading
          id="schedule-head" kanji="時" mark="The clock" title="Five states, one clock"
          voice="The sun crosses the sky once. A check-in brings it back to morning."
        />
      </div>
      <div className="home-clock__sky" aria-hidden="true">
        <div className="home-clock__night" />
        <svg className="home-clock__arc" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M10 14 Q50 14 90 76" />
        </svg>
        {SCHEDULE.map((s, i) => (
          <span key={s.key} className="home-clock__mark" style={{ '--ti': i / 4 } as CSSProperties} />
        ))}
        <div className="home-clock__sun"><Sun ring={false} /></div>
        <div className="home-clock__ridge"><Hill crown={0.4} /></div>
        <Birds x={18} y={30} />
      </div>
      <ol className="al-wrap home-clock__states">
        {SCHEDULE.map((s, i) => (
          <li key={s.key} className="home-clock__state" style={{ '--ti': i / 4 } as CSSProperties}>
            <span className="al-state" data-state={s.key}>{s.state}</span>
            <span className="home-clock__when">{s.when}</span>
            <span className="home-clock__who">{s.who}</span>
          </li>
        ))}
      </ol>
    </Scene>
  );
}

const NEEDS: { dt: string; dd: ReactNode }[] = [
  { dt: 'A Stellar wallet', dd: 'Freighter, Albedo, xBull or Lobstr' },
  {
    dt: 'A funded account',
    dd: <>On testnet, <a className="al-link" href="https://developers.stellar.org/docs/learn/fundamentals/networks#friendbot" target="_blank" rel="noreferrer">Friendbot</a> sends free test XLM</>,
  },
  {
    dt: 'The contract',
    dd: <>
      {isContractConfigured
        ? <a className="al-link home-ema__address" href={explorerLink.contract(config.contractId)} target="_blank" rel="noreferrer">{shortAddress(config.contractId, 8)}</a>
        : 'Not configured in this build'}
      {isContractConfigured && <> on Stellar {config.network === 'mainnet' ? 'mainnet' : 'testnet'}</>}
    </>,
  },
  { dt: 'The fee', dd: '10% of each claim, paid to the platform treasury, and nothing else' },
];

/** The torii stairway at sunrise: what to bring, written on votive plaques, and the first step. */
function Needs() {
  return (
    <Scene id="needs" className="home-needs" label="needs-head">
      <Backdrop w={1600} h={900} focus={0.62} className="home-needs__art">
        <ToriiScene />
        <Birds x={50} y={20} count={4} />
      </Backdrop>
      <PetalField count={14} seed={59} />
      <div className="al-wrap home-words">
        <ChapterHeading
          id="needs-head" kanji="始" mark="To begin" title="What you need"
          voice="A wallet, some test XLM, and two minutes to try it."
        />
        <dl className="home-ema">
          {NEEDS.map((n, i) => (
            <div key={n.dt} className="home-ema__plaque" data-step style={{ '--swing': `${(i % 2 ? 1 : -1) * (5 + i)}deg` } as CSSProperties}>
              <div className="home-ema__wood">
                <dt>{n.dt}</dt>
                <dd>{n.dd}</dd>
              </div>
            </div>
          ))}
        </dl>
        <div className="home-close">
          <p className="home-close__line">Try a two-minute threshold on testnet</p>
          <div className="home-actions">
            <InkLink to="/app">Open the vault</InkLink>
            <InkAnchor href={SOURCE}>Read the contract</InkAnchor>
          </div>
        </div>
      </div>
    </Scene>
  );
}

export default function Landing() {
  return (
    <ScrollPage current="home" className="home" sections={SECTIONS}>
      <Hero />
      <About />
      <Roles />
      <Vow />
      <Schedule />
      <Needs />
    </ScrollPage>
  );
}
