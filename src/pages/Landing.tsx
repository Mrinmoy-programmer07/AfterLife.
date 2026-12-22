import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { config, explorerLink, isContractConfigured } from '@/config/network';
import { shortAddress } from '@/lib/format';
import { derive, PHASE_LABEL, type Reading } from '@/lib/protocolState';
import type { Protocol } from '@/lib/types';
import { Wordmark } from '@/components/Logo';
import { SceneFrame } from '@/three/SceneFrame';
import { EmberDust, StarField } from '@/three/Atmosphere';
import { Hourglass } from '@/three/Hourglass';
import { OwnerVault } from '@/three/OwnerVault';
import { GuardianVote } from '@/three/GuardianVote';
import { HeirClaim } from '@/three/HeirClaim';

const REPO = 'https://github.com/Mrinmoy-programmer07/AfterLife';
const SOURCE = `${REPO}/blob/main/contracts/afterlife/src/lib.rs`;

// ---------------------------------------------------------------------------
// Hero demo: a 30-day threshold, run day by day through the real derive()
// ---------------------------------------------------------------------------

const DAY = 17_280; // ledgers
const DEMO_THRESHOLD_DAYS = 30;
const LAST_DAY = 40; // past death, so every state shows
const STILL_DAY = 18; // the frame shown when the scene holds still
const TICK_MS = 450; // one example day
const HOLD_TICKS = 6; // rest on the emptied glass before turning it over

function demoReading(day: number): { reading: Reading; text: string } {
  const p: Protocol = {
    isRegistered: true, lastHeartbeatLedger: 0, inactivityThresholdLedgers: DEMO_THRESHOLD_DAYS * DAY,
    isDead: day >= 36, initialVaultBalance: 0n, vestingStartLedger: 36 * DAY, totalAllocationBps: 10_000,
    deathDeclarationLedger: 36 * DAY,
  };
  const votes = { voters: day >= 33 && day < 36 ? ['first guardian'] : [], required: 2 };
  const reading = derive(p, day * DAY + 1, votes);
  const left = DEMO_THRESHOLD_DAYS - day;
  const text = {
    active: `${left} days before guardians may vote`,
    warning: left > 0 ? `${left} days left, time to check in` : 'Threshold passed, guardians may vote',
    pending: 'One of two guardian votes is in',
    executing: 'Death declared, heirs begin to vest',
    completed: 'Every heir has claimed',
  }[reading.phase];
  return { reading, text };
}

/** Runs the example clock while its scene runs: on screen, not paused, motion allowed. */
function HeroDemo() {
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState({ day: STILL_DAY, cycle: 0, hold: 0 });
  const { reading, text } = useMemo(() => demoReading(clock.day), [clock.day]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setClock((c) => {
      if (c.day < LAST_DAY) return { ...c, day: c.day + 1 };
      if (c.hold < HOLD_TICKS) return { ...c, hold: c.hold + 1 };
      return { day: 0, cycle: c.cycle + 1, hold: 0 }; // turn the glass over
    }), TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);

  const label = running
    ? 'An example hourglass on a 30-day threshold, emptying day by day from active to warning to the guardian vote and a declared death, then turned over to start again'
    : `Example hourglass on a 30-day threshold, day ${clock.day}: ${PHASE_LABEL[reading.phase]}, ${text.toLowerCase()}`;

  return (
    <div className="hero__visual">
      <SceneFrame
        className="hero__scene"
        label={label}
        camera={{ position: [0, 0.2, 9.5], fov: 38 }}
        onRunningChange={setRunning}
      >
        <StarField />
        <EmberDust heat={reading.heat} radius={4.5} />
        <Hourglass fill={1 - reading.ratio} heat={reading.heat} settled={reading.phase === 'executing'} cycle={clock.cycle} />
      </SceneFrame>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Roles switcher: one 3D scene per role, every panel real without script
// ---------------------------------------------------------------------------

const ROLES = [
  {
    key: 'owner', tab: 'Owner', title: 'Deposit, name, check in',
    line: 'Fund the vault, list guardians and heirs, and prove life before the threshold runs out.',
    facts: [['Threshold', 'from 2 minutes on testnet'], ['Guardians', 'up to 10'], ['Heirs', 'up to 20, shares in basis points']],
    label: 'Example: XLM drops into a strongbox, the ticks round its dial light up as time passes, and a check-in turns the dial back to zero',
  },
  {
    key: 'guardian', tab: 'Guardian', title: 'Watch the clock, vote when it runs out',
    line: 'A guardian can confirm inactivity only after the threshold passes, and never touches the funds.',
    facts: [['Majority', '1 of 1, 2 of 3, 3 of 4'], ['A heartbeat', 'clears every vote'], ['Funds', 'out of reach']],
    label: 'Example: three guardian lanterns around a padlock; two light up and send a beam to the lock, and at the majority it opens'
  },
  {
    key: 'beneficiary', tab: 'Beneficiary', title: 'Claim what has vested',
    line: 'Linear shares vest ledger by ledger. Cliff shares pay out all at once when the term ends.',
    facts: [['Fee', '10% of each claim'], ['Revival', 'the owner can undo it within 120 ledgers'], ['Claims', 'as often as you like']],
    label: 'Example: vested coins drop into a glass tube, then hop across to the heir when claimed'
  },
] as const;

function RoleScene({ k }: { k: (typeof ROLES)[number]['key'] }) {
  if (k === 'owner') return <OwnerVault />;
  if (k === 'guardian') return <GuardianVote demo total={3} voted={0} required={2} />;
  return <HeirClaim demo vested={0} claimed={0} />;
}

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
    <section className="lp-section lp-roles" aria-labelledby="roles-head">
      <div className="lp-head">
        <h2 id="roles-head">Three people, one vault</h2>
        <div className="seg" role="tablist" aria-label="Role" onKeyDown={onKey}>
          {ROLES.map((r, i) => (
            <button
              key={r.key} id={`role-tab-${r.key}`} type="button" role="tab"
              aria-selected={i === active} aria-controls={`role-${r.key}`} tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
            >
              {r.tab}
            </button>
          ))}
        </div>
      </div>
      {ROLES.map((r, i) => (
        <div key={r.key} id={`role-${r.key}`} role="tabpanel" aria-labelledby={`role-tab-${r.key}`} hidden={i !== active} className="lp-role">
          <div className="lp-role__text">
            <h3>{r.title}</h3>
            <p>{r.line}</p>
            <dl className="lp-facts">
              {r.facts.map(([dt, dd]) => (
                <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>
              ))}
            </dl>
          </div>
          {i === active && (
            <SceneFrame className="lp-role__scene" label={r.label} camera={{ position: [0, 0, 8.5], fov: 40 }}>
              <RoleScene k={r.key} />
            </SceneFrame>
          )}
        </div>
      ))}
    </section>
  );
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

const SCHEDULE: { heat: number; state: string; when: string; who: string }[] = [
  { heat: 1, state: 'Active', when: 'The owner proves life', who: 'The owner, any time' },
  { heat: 3, state: 'Warning', when: '70% of the threshold has passed', who: 'The owner, before it runs out' },
  { heat: 5, state: 'Pending', when: 'A guardian confirms inactivity', who: 'The other guardians, until a majority' },
  { heat: 6, state: 'Executing', when: 'A majority of guardians agree', who: 'Heirs claim; the owner may revive for 120 ledgers' },
  { heat: 0, state: 'Completed', when: 'Every heir has claimed in full', who: 'Nobody' },
];

const CONTRAST = [
  { what: 'The keys', without: 'Your seed phrase goes with you.', with: 'Nothing to hand over. The contract holds the XLM.' },
  { what: 'Who decides', without: 'Nobody, or a court, months later.', with: 'Guardians you chose, by majority, after your threshold.' },
  { what: 'What heirs get', without: 'An address they can see and never open.', with: 'Their share, on the vesting schedule you set.' },
];

export default function Landing() {
  return (
    <div className="lp">
      <header className="lp-nav topbar">
        <div className="lp-nav__inner">
          <Link to="/" className="lp-nav__home" aria-label="AfterLife home"><Wordmark /></Link>
          <nav aria-label="Page" className="lp-nav__links">
            <a href="#schedule">How it works</a>
            <a href={REPO} target="_blank" rel="noreferrer">Source</a>
          </nav>
          <Link to="/app" className="btn btn--sm">Open the vault</Link>
        </div>
      </header>

      <main id="main">
        <section className="lp-hero" aria-labelledby="hero-head">
          <div className="lp-hero__inner">
            <div className="hero__text">
              <h1 id="hero-head">Inheritance for XLM, kept by a clock</h1>
              <p className="lead">Check in now and then. Go quiet, and your heirs claim.</p>
              <div className="hero__actions">
                <Link to="/app" className="btn btn--primary">Open the vault</Link>
                <a href={SOURCE} className="btn" target="_blank" rel="noreferrer">Read the contract</a>
              </div>
            </div>
            <HeroDemo />
          </div>
        </section>

        <section className="lp-section lp-contrast" aria-labelledby="contrast-head">
          <div className="lp-head"><h2 id="contrast-head">What a silent wallet turns into</h2></div>
          <div className="lp-rows" role="table" aria-labelledby="contrast-head">
            <div role="row" className="lp-rows__row lp-rows__row--head">
              <span role="columnheader" />
              <span role="columnheader">Without a plan</span>
              <span role="columnheader">With AfterLife</span>
            </div>
            {CONTRAST.map((r) => (
              <div role="row" className="lp-rows__row" key={r.what}>
                <span role="rowheader" className="lp-rows__what">{r.what}</span>
                <span role="cell" className="muted">{r.without}</span>
                <span role="cell">{r.with}</span>
              </div>
            ))}
          </div>
        </section>

        <Roles />

        <section className="lp-section lp-statement" aria-label="Guardian limits">
          <p className="lp-statement__line">Guardians can vote but never touch the XLM</p>
          <a className="link" href={SOURCE} target="_blank" rel="noreferrer">See confirm_inactivity in the source</a>
        </section>

        <section className="lp-section lp-schedule" id="schedule" aria-labelledby="schedule-head">
          <div className="lp-head lp-head--split">
            <h2 id="schedule-head">Five states, one clock</h2>
            <p className="lead">The colour of each state is how hot the vault has run.</p>
          </div>
          <div className="table-wrap">
            <table className="table lp-table">
              <thead><tr><th scope="col">State</th><th scope="col">Begins when</th><th scope="col">Who acts</th></tr></thead>
              <tbody>
                {SCHEDULE.map((s) => (
                  <tr key={s.state}>
                    <th scope="row"><span className="phase"><span className="ramp" data-heat={s.heat} aria-hidden="true" />{s.state}</span></th>
                    <td>{s.when}</td>
                    <td className="muted">{s.who}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lp-section lp-needs" aria-labelledby="needs-head">
          <div className="lp-head"><h2 id="needs-head">What you need</h2></div>
          <dl className="lp-index">
            <div><dt>A Stellar wallet</dt><dd>Freighter, Albedo, xBull or Lobstr</dd></div>
            <div><dt>A funded account</dt><dd>On testnet, <a href="https://developers.stellar.org/docs/learn/fundamentals/networks#friendbot" target="_blank" rel="noreferrer">Friendbot</a> sends free test XLM</dd></div>
            <div>
              <dt>The contract</dt>
              <dd>
                {isContractConfigured
                  ? <a className="mono" href={explorerLink.contract(config.contractId)} target="_blank" rel="noreferrer">{shortAddress(config.contractId, 8)}</a>
                  : 'Not configured in this build'}
                {isContractConfigured && <> on Stellar {config.network === 'mainnet' ? 'mainnet' : 'testnet'}</>}
              </dd>
            </div>
            <div><dt>The fee</dt><dd>10% of each claim, paid to the platform treasury, and nothing else</dd></div>
          </dl>
        </section>

        <section className="lp-band" aria-labelledby="close-head">
          <div className="lp-band__inner">
            <h2 id="close-head">Try a two-minute threshold on testnet</h2>
            <Link to="/app" className="btn">Open the vault</Link>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-footer__inner">
          <p className="lp-footer__line">Check in, or your guardians will</p>
          <ul className="lp-footer__links">
            <li><a href={REPO} target="_blank" rel="noreferrer">Source on GitHub</a></li>
            {isContractConfigured && <li><a href={explorerLink.contract(config.contractId)} target="_blank" rel="noreferrer">Contract on Stellar Expert</a></li>}
            <li><a href="https://forms.gle/PqcBEm5bqUFACZWr6" target="_blank" rel="noreferrer">Send feedback</a></li>
          </ul>
          <p className="lp-footer__legal">MIT licence. Testnet software, not audited: do not store real value.</p>
        </div>
      </footer>
    </div>
  );
}
