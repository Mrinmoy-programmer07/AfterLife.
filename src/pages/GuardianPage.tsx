import { useSearchParams } from 'react-router-dom';
import { actions } from '@/lib/contract';
import { ledgersToDuration } from '@/lib/format';
import { PHASE_LABEL } from '@/lib/protocolState';
import { useVault } from '@/hooks/useVault';
import { useTx } from '@/hooks/useTx';
import { useWallet } from '@/wallet/WalletProvider';
import { Address, ConnectGate, Empty, ErrorState, Loading, OwnerLookup, PhaseChip, Stat } from '@/components/ui';
import { VaultTimer } from '@/components/VaultTimer';
import { SceneFrame } from '@/three/SceneFrame';
import { GuardianVote } from '@/three/GuardianVote';

function Watch({ owner, me }: { owner: string; me: string }) {
  const vault = useVault(owner);
  const { run, busy } = useTx();

  if (vault.loading) return <Loading rows={3} label="Loading the owner's vault" />;
  if (vault.error) return <ErrorState error={vault.error} onRetry={vault.refetch} />;
  if (!vault.registered || !vault.protocol) {
    return <Empty title="No vault at this address"><p>Check the address with the owner. It is their wallet address.</p></Empty>;
  }
  if (!vault.reading) return <Loading rows={2} label="Reading the ledger" />;

  const { protocol, reading, votes, guardians } = vault;
  const isGuardian = guardians.some((g) => g.wallet === me);
  const voted = votes.voters.includes(me);
  const can = isGuardian && reading.votingOpen && !voted && !protocol.isDead;

  const why = !isGuardian
    ? 'Your wallet is not one of this vault\u2019s guardians. You can watch, not vote.'
    : protocol.isDead
      ? 'Death has been declared. Your part is done.'
      : voted
        ? `Your vote is in. ${votes.required - votes.voters.length} more needed.`
        : !reading.votingOpen
          ? 'If the owner stays silent until the timer runs out, you can vote.'
          : 'The owner has been silent past their threshold.';

  return (
    <div className="role-view">
      <SceneFrame
        className="role-view__scene"
        label={`A padlock ringed by ${guardians.length} guardian lanterns: ${votes.voters.length} lit, ${votes.required} needed to open it`}
        camera={{ position: [0, 0, 8], fov: 40 }}
      >
        <GuardianVote total={guardians.length} voted={votes.voters.length} required={votes.required} />
      </SceneFrame>

      <div className="role-view__body">
        <div className="role-view__head">
          <PhaseChip reading={reading} />
          <h1>Watching <Address value={owner} /></h1>
        </div>
        <VaultTimer protocol={protocol} reading={reading} ledger={vault.ledger} role="guardian" />
        <dl className="stats">
          <Stat label="Silent for">{ledgersToDuration(reading.elapsed)}</Stat>
          <Stat label="Threshold">{ledgersToDuration(protocol.inactivityThresholdLedgers)}</Stat>
          <Stat label="Votes">{votes.voters.length} <small>of {votes.required}</small></Stat>
        </dl>
        <div className="meter" role="meter" aria-label="Share of the threshold passed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(reading.ratio * 100)}>
          <span style={{ transform: `scaleX(${reading.ratio})` }} />
        </div>
        <p className="role-view__why">{why}</p>
        {isGuardian && !protocol.isDead && (
          <button
            type="button" className="btn btn--primary" disabled={!can || busy !== null} aria-busy={busy === 'Confirm inactivity'}
            onClick={() => void run('Confirm inactivity', (c) => actions.confirmInactivity(c, owner))}
          >
            Confirm inactivity
          </button>
        )}
        <p className="muted role-view__note">
          State: {PHASE_LABEL[reading.phase]}. If the owner proves life, every vote in this round is cleared.
        </p>
      </div>
    </div>
  );
}

export default function GuardianPage() {
  const { address } = useWallet();
  const [params, setParams] = useSearchParams();
  const owner = params.get('owner') ?? '';

  return (
    <ConnectGate why="Guardians sign their vote with the wallet the owner listed. Connect it to watch a vault.">
      <div className="role-page">
        <OwnerLookup key={owner} initial={owner} onSubmit={(o) => setParams({ owner: o })} />
        {owner && address ? <Watch owner={owner} me={address} /> : (
          <Empty title="Whose vault are you guarding?">
            <p>Paste the owner&rsquo;s Stellar address. They can share this page&rsquo;s link with you once it is filled in.</p>
          </Empty>
        )}
      </div>
    </ConnectGate>
  );
}
