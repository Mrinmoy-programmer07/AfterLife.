import { PROTOCOL } from '@/config/network';
import { splitMs } from '@/lib/format';
import type { Reading } from '@/lib/protocolState';
import type { Protocol } from '@/lib/types';
import { LEDGER_MS, useLedgerCloseTime, useLedgerTime, useNow } from '@/hooks/useCountdown';

type Mode = 'closed' | 'open' | 'grace';
type Role = 'owner' | 'guardian';

const LABEL: Record<Role, Record<Mode, string>> = {
  owner: {
    closed: 'Your vault opens to guardians in',
    open: 'Open to guardians for',
    grace: 'Your revive window closes in',
  },
  guardian: {
    closed: 'The vault opens to your vote in',
    open: 'Open to guardian votes for',
    grace: 'The owner can still revive it for',
  },
};

const pad = (n: number) => String(n).padStart(2, '0');
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const at = (n: number) => n.toLocaleString('en-US');

/**
 * A live clock for the vault's next deadline. It runs from the moment of
 * the last check-in (the close time of that ledger, from Horizon) for
 * exactly the threshold the owner set, so a 2-minute threshold reads 2:00
 * at the check-in and 0:00 two minutes later. After that it counts up how
 * long voting has been open; after a declared death it counts down the
 * owner's revive window the same way.
 */
export function VaultTimer({ protocol, reading, ledger, role }: { protocol: Protocol; reading: Reading; ledger: number; role: Role }) {
  const mode: Mode | null = protocol.isDead
    ? reading.graceLeft > 0 ? 'grace' : null
    : reading.votingOpen ? 'open' : 'closed';

  // the clock starts at a ledger and runs for a span of ledgers
  const from = mode === 'grace' ? protocol.deathDeclarationLedger : protocol.lastHeartbeatLedger;
  const span = mode === 'grace' ? PROTOCOL.REVIVE_GRACE_LEDGERS : protocol.inactivityThresholdLedgers;
  const started = useLedgerCloseTime(mode ? from : null);
  // until Horizon answers, estimate from the latest ledger seen
  const estimate = useLedgerTime(mode ? from + span : null, ledger);
  const now = useNow();

  const deadline = started !== null ? started + span * LEDGER_MS : estimate;
  if (!mode || deadline === null) return null;

  const ms = mode === 'open' ? now - deadline : deadline - now;
  const { d, h, m, s } = splitMs(ms);
  const cells: [string, string][] = [
    ...(d > 0 ? [[String(d), d === 1 ? 'day' : 'days'] as [string, string]] : []),
    [pad(h), 'hours'], [pad(m), 'min'], [pad(s), 'sec'],
  ];
  // the contract takes a vote only strictly after the threshold, one ledger later
  const label = mode === 'closed' && ms <= 0 ? 'Opening to guardians with the next ledger' : LABEL[role][mode];
  const spoken = [d && plural(d, 'day'), h && plural(h, 'hour'), plural(m, 'minute')].filter(Boolean).join(' ');
  const votesFrom = protocol.lastHeartbeatLedger + protocol.inactivityThresholdLedgers + 1;

  const note = mode === 'grace'
    ? `Counted from the declaration at ledger ${at(from)}. The window closes at ledger ${at(from + span)}.`
    : mode === 'open'
      ? `Votes have been accepted since ledger ${at(votesFrom)}.`
      : `Counted from ${role === 'owner' ? 'your' : 'the owner\u2019s'} last check-in at ledger ${at(from)}. Votes open at ledger ${at(votesFrom)}.`;

  return (
    <div className="timer" data-mode={mode} role="timer" aria-label={`${label} about ${spoken}`}>
      <p className="timer__label">{label}</p>
      <p className="timer__digits" aria-hidden="true">
        {cells.map(([value, unit]) => (
          <span key={unit} className="timer__cell">
            <span className="figure timer__num">{value}</span>
            <span className="timer__unit">{unit}</span>
          </span>
        ))}
      </p>
      <p className="timer__note">
        {note}
        {started === null && ' Estimated until the check-in time loads.'}
      </p>
    </div>
  );
}
