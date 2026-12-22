import { PROTOCOL } from '@/config/network';
import type { Reading } from '@/lib/protocolState';
import type { Protocol } from '@/lib/types';
import { splitMs } from '@/lib/format';
import { useLedgerTime, useNow } from '@/hooks/useCountdown';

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

/**
 * A live clock for the vault's next deadline: until guardians may vote,
 * how long voting has been open, or how long the owner has left to revive
 * a declared death. Ledger times are estimated at about 5 s each.
 */
export function VaultTimer({ protocol, reading, ledger, role }: { protocol: Protocol; reading: Reading; ledger: number; role: Role }) {
  // the contract accepts a vote only strictly after heartbeat + threshold
  const opensAt = protocol.lastHeartbeatLedger + protocol.inactivityThresholdLedgers + 1;
  const graceEnds = protocol.deathDeclarationLedger + PROTOCOL.REVIVE_GRACE_LEDGERS;
  const mode: Mode | null = protocol.isDead
    ? reading.graceLeft > 0 ? 'grace' : null
    : reading.votingOpen ? 'open' : 'closed';
  const targetLedger = mode === 'grace' ? graceEnds : mode ? opensAt : null;

  const at = useLedgerTime(targetLedger, ledger);
  const now = useNow();
  if (!mode || at === null || targetLedger === null) return null;

  const ms = mode === 'open' ? now - at : at - now;
  const { d, h, m, s } = splitMs(ms);
  const cells: [string, string][] = [
    ...(d > 0 ? [[String(d), d === 1 ? 'day' : 'days'] as [string, string]] : []),
    [pad(h), 'hours'], [pad(m), 'min'], [pad(s), 'sec'],
  ];
  const label = mode === 'closed' && ms <= 0 ? 'Opening to guardians now' : LABEL[role][mode];
  const spoken = [d && plural(d, 'day'), h && plural(h, 'hour'), plural(m, 'minute')].filter(Boolean).join(' ');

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
        {mode === 'open' ? 'Opened' : mode === 'grace' ? 'Closes' : 'Opens'} at ledger {targetLedger.toLocaleString('en-US')}.
        {' '}An estimate: a ledger closes about every {PROTOCOL.SECONDS_PER_LEDGER} s.
      </p>
    </div>
  );
}
