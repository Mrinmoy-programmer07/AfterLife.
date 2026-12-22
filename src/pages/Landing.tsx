import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { config, explorerLink, isContractConfigured } from '@/config/network';
import { shortAddress } from '@/lib/format';
import { Sun, Mountains, Hill, Clouds, Pagoda, Shrine, InkEdge } from '@/design/scenery/Scenery';
import { Backdrop } from '@/design/scenery/Backdrop';
import { Birds, Motes } from '@/design/scenery/Ambient';
import { BellScene } from '@/design/scenery/Paintings';
import { MangaStrip, MangaPanel } from '@/design/manga/MangaStrip';
import type { Motion } from '@/design/living/LivingPicture';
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

/**
 * How the guild's painting moves (LivingPicture), in percent of the picture: the war banners
 * stream, the paper streamers on the rope stir, the sun and the seal on the door breathe
 * together, and clouds roll through the dusk and the sea of cloud below the plateau.
 */
const VAULT_LIFE: Motion = {
  soft: 2.5,
  flutter: {
    amp: 0.006, freq: 18, speed: 3.2,
    regions: [
      { poly: [[47, 31.5], [50.6, 31.5], [50.6, 56], [47, 56]] },
      { poly: [[92.4, 24.5], [96.4, 24.5], [96.4, 53], [92.4, 53]] },
      ...[61.9, 65.2, 70, 73.9, 77.2].map((x) => ({ ellipse: [x, 43.2, 1.2, 3.2] as [number, number, number, number], s: 0.5 })),
    ],
  },
  glow: { color: [1, 0.48, 0.22], strength: 0.24, speed: 0.9, regions: [{ ellipse: [74, 11.5, 13, 9.5] }, { ellipse: [69.7, 51, 1.6, 4.5], s: 0.8 }] },
  drift: {
    dir: [1, 0], speed: 0.2, reach: 0.012,
    regions: [
      { poly: [[0, 40], [46, 30], [46, 44], [36, 46], [0, 56]], s: 0.8 },
      { poly: [[44, 10], [61, 6], [61, 16], [55, 20], [44, 21]], s: 0.7 },
      { poly: [[84, 3], [100, 3], [100, 14], [90, 13]], s: 0.7 },
      { poly: [[0, 68], [24, 66], [33, 71], [30, 84], [0, 86]] },
    ],
  },
};

/** The guild holds the vault: seven guardians on watch around it, facing out, never touching it. */
function Vow() {
  return (
    <Scene id="vow" className="home-vow al-ink" label="vow-head">
      <Backdrop src="/art/scenes/guild-vault.webp" w={1536} h={864} focus={1} motion={VAULT_LIFE} className="home-vow__art">
        <Birds x={57} y={9} />
        <Motes x={50} y={30} w={44} h={44} seed={5} />
      </Backdrop>
      <PetalField count={8} seed={47} />
      <div className="al-wrap home-words">
        <ChapterHeading
          id="vow-head" kanji="封" mark="The seal" title="Guardians can vote but never touch the XLM"
          voice="They can say I am gone. They can never take a single coin."
        />
        <a className="al-link home-vow__link" href={SOURCE} target="_blank" rel="noreferrer">See confirm_inactivity in the source</a>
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
 * How each panel's painting moves on its own (LivingPicture), in percent of the picture: the
 * bell swings and the sun breathes at dawn, clouds pass the silent bell at dusk, the banner and
 * cape whip in the wind, the vault's light trembles and its seal streams, the moonlit blossom sways.
 */
const LIFE: Record<string, Motion> = {
  active: {
    drift: { dir: [1, 0], speed: 0.22, reach: 0.022, regions: [{ ellipse: [18, 19, 21, 7] }, { ellipse: [20, 50, 26, 8], s: 0.8 }, { ellipse: [26, 61, 28, 6], s: 0.8 }, { ellipse: [14, 70, 20, 5], s: 0.6 }] },
    glow: { color: [1, 0.5, 0.25], strength: 0.24, speed: 1.1, regions: [{ ellipse: [61, 16.5, 18, 11.5] }] },
    sway: { pivot: [79.6, 28.6], angle: 1.6, speed: 2.2, regions: [{ poly: [[72.5, 29.5], [86.5, 29.5], [87.5, 44.5], [71.5, 44.5]] }] },
  },
  warning: {
    drift: { dir: [1, 0], speed: 0.18, reach: 0.02, regions: [{ poly: [[0, 23], [13, 21], [18, 28], [38, 31], [39, 44], [0, 45]] }] },
    glow: { color: [1, 0.45, 0.2], strength: 0.32, speed: 0.8, regions: [{ ellipse: [20.4, 39.8, 8, 4.4] }] },
    flutter: { amp: 0.005, freq: 9, speed: 1.6, regions: [{ poly: [[0, 0], [32, 0], [30, 12], [22, 20], [0, 22]], s: 0.8 }] },
  },
  pending: {
    flutter: {
      amp: 0.01, freq: 16, speed: 4.5,
      regions: [
        { poly: [[46, 0], [66, 0], [88, 9], [95, 25], [90, 37], [74, 34], [54, 30], [44, 18]], s: 0.55 },
        { poly: [[63, 4], [86, 8], [95, 25], [90, 37], [76, 34], [66, 22]], s: 0.45 },
        { poly: [[46, 38], [54, 37], [72, 44], [74, 57], [60, 57], [48, 50]], s: 0.7 },
        { poly: [[0, 58], [24, 57], [32, 63], [22, 100], [0, 100]], s: 0.35 },
      ],
    },
    drift: { dir: [1, 0.35], speed: 0.3, reach: 0.02, regions: [{ poly: [[0, 0], [36, 0], [30, 8], [20, 14], [0, 24]], s: 0.9 }, { ellipse: [93, 47, 7, 8], s: 0.8 }, { ellipse: [79, 55, 20, 2.6], s: 0.7 }, { ellipse: [80, 80, 22, 9], s: 0.5 }] },
    glow: { color: [1, 0.4, 0.2], strength: 0.36, speed: 1, regions: [{ ellipse: [80.5, 61, 5.5, 3] }] },
  },
  executing: {
    glow: { color: [1, 0.92, 0.78], strength: 0.3, speed: 1.4, regions: [{ ellipse: [44, 33, 12, 19] }] },
    shimmer: { amp: 0.006, regions: [{ ellipse: [43, 35, 12, 17], s: 0.8 }] },
    flutter: { amp: 0.007, freq: 12, speed: 3.5, regions: [{ poly: [[61, 9], [70, 9], [83, 24], [81, 28], [67, 22]] }, { poly: [[0, 2], [21, 2], [21, 40], [0, 40]], s: 0.35 }, { poly: [[80, 20], [100, 0], [100, 42], [80, 42]], s: 0.35 }] },
  },
  completed: {
    glow: { color: [0.95, 0.92, 0.82], strength: 0.18, speed: 0.7, regions: [{ ellipse: [28, 11, 13.5, 9.5] }] },
    flutter: { amp: 0.004, freq: 7, speed: 1.3, regions: [{ poly: [[52, 0], [100, 0], [100, 31], [88, 28], [74, 15], [56, 5]], s: 0.8 }, { poly: [[0, 0], [18, 0], [20, 50], [0, 55]], s: 0.35 }] },
  },
};

/** How each state is drawn: its panel's picture, light, effect and sound. */
const PANELS: Record<string, Omit<Parameters<typeof MangaPanel>[0], 'caption'>> = {
  active: { src: '/art/saga/dawn.webp', w: 1024, h: 1536, tilt: -0.6, light: { x: 62, y: 16, r: 70, tone: 'sun' }, rays: true, effect: 'rings', at: { x: 80, y: 38 }, sfx: 'ゴォン', sfxAt: { x: 84, y: 64 } },
  warning: { src: '/art/saga/dusk.webp', w: 1024, h: 1536, tilt: 0.7, light: { x: 14, y: 26, r: 48, tone: 'sun' }, effect: 'dusk', sfx: 'シン…', sfxAt: { x: 78, y: 70 } },
  pending: { src: '/art/saga/banner.webp', w: 1024, h: 1536, tilt: -0.4, light: { x: 52, y: 41, r: 40, tone: 'sun' }, effect: 'wind', sfx: 'バッ', sfxAt: { x: 82, y: 22 } },
  executing: { src: '/art/saga/open.webp', w: 1024, h: 1536, tilt: 0.5, light: { x: 47, y: 37, r: 90, tone: 'door' }, rays: true, effect: 'lines', at: { x: 47, y: 37 }, sfx: 'ゴゴゴ', sfxAt: { x: 16, y: 40 } },
  completed: { src: '/art/saga/moon.webp', w: 1024, h: 1536, tilt: -0.5, light: { x: 19, y: 7, r: 46, tone: 'moon' }, effect: 'petals' },
};

/**
 * The clock as a manga: five panels the page turns as you scroll, from the morning the owner
 * rings the bell to the night the emptied vault stands open under the moon. Each panel is one
 * state, its narration box saying when it comes and who can act.
 */
function Schedule() {
  return (
    <Scene id="schedule" className="home-saga" label="schedule-head">
      <MangaStrip
        intro={
          <ChapterHeading
            id="schedule-head" kanji="時" mark="The clock" title="Five states, one clock"
            voice="The sun crosses the sky once. A check-in brings it back to morning."
          />
        }
      >
        {SCHEDULE.map((s) => (
          <MangaPanel
            key={s.key}
            {...PANELS[s.key]}
            motion={LIFE[s.key]}
            captionAt={s.key === 'pending' || s.key === 'completed' ? 'bottom' : 'top'}
            caption={<><span className="al-state" data-state={s.key}>{s.state}</span><strong>{s.when}</strong><small>{s.who}</small></>}
          >
            {s.key === 'active' && <div className="manga-panel__actor home-saga__owner"><Character pose="owner-stand" decorative /></div>}
          </MangaPanel>
        ))}
      </MangaStrip>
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

/**
 * How the torii painting moves (LivingPicture): the cherry trees beside the stair sway, the sun
 * behind the summit breathes, and mist and cloud roll through the valleys.
 */
const TORII_LIFE: Motion = {
  soft: 4,
  flutter: {
    amp: 0.0035, freq: 8, speed: 1.4,
    regions: [
      { poly: [[85, 26], [92, 16], [100, 14], [100, 66], [96, 66], [91, 62], [87.5, 50]], s: 0.8 },
      { poly: [[34, 100], [36, 86], [42, 72], [50, 60], [57, 52], [64, 50], [66, 56], [60, 66], [58, 74], [52, 86], [48, 100]], s: 0.8 },
    ],
  },
  glow: { color: [1, 0.4, 0.2], strength: 0.22, speed: 0.8, regions: [{ ellipse: [77.8, 6, 9, 5.5] }, { ellipse: [68.8, 15, 1.6, 7] }, { ellipse: [86, 13, 2.5, 8] }] },
  drift: {
    dir: [1, 0], speed: 0.2, reach: 0.012,
    regions: [
      { ellipse: [18, 75.5, 18, 3] },
      { ellipse: [32, 90, 7, 7], s: 0.7 },
      { ellipse: [46, 59, 6, 4], s: 0.8 },
      { ellipse: [10, 38, 10, 4] },
      { ellipse: [20, 60.5, 11, 2.5], s: 0.8 },
      { ellipse: [60, 27.5, 7, 2.5], s: 0.8 },
      { ellipse: [68, 16.5, 6, 2], s: 0.6 },
      { poly: [[88, 6], [100, 4], [100, 22], [94, 22]], s: 0.6 },
    ],
  },
};

/** The torii stairway at sunrise: what to bring, written on votive plaques, and the first step. */
function Needs() {
  return (
    <Scene id="needs" className="home-needs" label="needs-head">
      <Backdrop src="/art/scenes/torii-stair.webp" w={1536} h={864} focus={0.75} motion={TORII_LIFE} className="home-needs__art">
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
