import { actions } from '@/lib/contract';
import { ledgersToDuration } from '@/lib/format';
import { PHASE_LABEL, type Reading } from '@/lib/protocolState';
import type { Protocol, VoteStatus } from '@/lib/types';
import { useTx } from '@/hooks/useTx';
import { PhaseChip } from '@/components/ui';
import { VaultTimer } from '@/components/VaultTimer';
import { SceneFrame } from '@/three/SceneFrame';
import { EmberDust } from '@/three/Atmosphere';
import { Hourglass } from '@/three/Hourglass';

function sentence(r: Reading, votes: VoteStatus): string {
  switch (r.phase) {
    case 'active':
      return 'Every proof of life starts this clock again.';
    case 'warning':
      return r.votingOpen
        ? 'Your threshold has passed. Guardians may vote now.'
        : 'Most of your threshold has passed. Prove life to reset the clock.';
    case 'pending':
      return `${votes.voters.length} of ${votes.required} guardian votes are in. Prove life to clear them.`;
    case 'executing':
      return r.graceLeft > 0
        ? 'Death was declared. Prove life before the window closes to revive the vault.'
        : 'Death was declared and the grace window has closed. Heirs are claiming.';
    case 'completed':
      return 'Every heir has claimed in full.';
  }
}

/** The owner's signature object: the hourglass and the one action it asks for. */
export function ClockPanel({ protocol, reading, votes, ledger }: { protocol: Protocol; reading: Reading; votes: VoteStatus; ledger: number }) {
  const { run, busy } = useTx();
  const dead = protocol.isDead;
  const canRevive = dead && reading.graceLeft > 0;
  const label = canRevive ? 'Revive vault' : 'Prove life';

  return (
    <section className="clock well" aria-labelledby="clock-head">
      <SceneFrame
        className="clock__scene"
        label={`Inactivity hourglass: ${PHASE_LABEL[reading.phase]}, ${Math.round((1 - reading.ratio) * 100)}% of the threshold left`}
        camera={{ position: [0, 0, 9], fov: 40 }}
      >
        <EmberDust heat={reading.heat} radius={3.6} count={260} />
        <Hourglass fill={1 - reading.ratio} heat={reading.heat} settled={dead} />
      </SceneFrame>
      <div className="clock__body">
        <h2 id="clock-head" className="visually-hidden">Your clock</h2>
        <PhaseChip reading={reading} />
        <VaultTimer protocol={protocol} reading={reading} ledger={ledger} role="owner" />
        <p className="clock__line">{sentence(reading, votes)}</p>
        <p className="muted clock__meta">
          Threshold {ledgersToDuration(protocol.inactivityThresholdLedgers)}, last proof of life at ledger {protocol.lastHeartbeatLedger.toLocaleString('en-US')}.
        </p>
        {(!dead || canRevive) && (
          <button
            type="button" className="btn btn--primary clock__action"
            onClick={() => void run(label, (c) => actions.proveLife(c))}
            disabled={busy !== null} aria-busy={busy === label}
          >
            {busy === label ? 'Signing…' : label}
          </button>
        )}
      </div>
    </section>
  );
}
