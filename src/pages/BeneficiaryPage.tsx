import { useSearchParams } from 'react-router-dom';
import { PROTOCOL } from '@/config/network';
import { actions } from '@/lib/contract';
import { bpsToPercent, formatXlm, ledgersToDuration } from '@/lib/format';
import type { Beneficiary, ClaimInfo } from '@/lib/types';
import { useClaimInfo, useVault } from '@/hooks/useVault';
import { useTx } from '@/hooks/useTx';
import { useWallet } from '@/wallet/WalletProvider';
import { Address, ConnectGate, Empty, ErrorState, Loading, OwnerLookup, PhaseChip, Stat } from '@/components/ui';
import { SceneFrame } from '@/three/SceneFrame';
import { HeirClaim } from '@/three/HeirClaim';

const share = (part: bigint, whole: bigint) => (whole > 0n ? Number((part * 10_000n) / whole) / 10_000 : 0);
const fee = (amount: bigint) => (amount * BigInt(PROTOCOL.PLATFORM_FEE_BPS)) / 10_000n;

function vestingWords(b: Beneficiary) {
  return b.vestingType === 'Linear'
    ? `vests gradually over ${ledgersToDuration(b.vestingDurationLedgers)}`
    : `pays out in full ${ledgersToDuration(b.vestingDurationLedgers)} after death is declared`;
}

function Claim({ owner, info }: { owner: string; info: ClaimInfo }) {
  const { run, busy } = useTx();
  const cut = fee(info.claimable);
  return (
    <div className="claim">
      <dl className="stats">
        <Stat label="Your entitlement">{formatXlm(info.totalEntitlement)} <small>XLM</small></Stat>
        <Stat label="Vested">{formatXlm(info.vestedAmount)} <small>XLM</small></Stat>
        <Stat label="Claimed">{formatXlm(info.alreadyClaimed)} <small>XLM</small></Stat>
      </dl>
      <div className="claim__now well">
        <p>
          <span className="figure claim__figure">{formatXlm(info.claimable, 7)} XLM</span>
          <span className="muted">claimable now</span>
        </p>
        {info.claimable > 0n ? (
          <p className="muted">
            You receive {formatXlm(info.claimable - cut, 7)} XLM. The 10% fee, {formatXlm(cut, 7)} XLM, goes to the platform treasury.
          </p>
        ) : (
          <p className="muted">{info.vestedAmount >= info.totalEntitlement && info.totalEntitlement > 0n ? 'You have claimed everything you were left.' : 'Nothing new has vested since your last claim.'}</p>
        )}
        <button
          type="button" className="btn btn--primary" disabled={info.claimable <= 0n || busy !== null} aria-busy={busy === 'Claim'}
          onClick={() => void run('Claim', (c) => actions.claim(c, owner))}
        >
          Claim {formatXlm(info.claimable - cut, 7)} XLM
        </button>
      </div>
    </div>
  );
}

function Inheritance({ owner, me }: { owner: string; me: string }) {
  const vault = useVault(owner);
  const dead = Boolean(vault.protocol?.isDead);
  const claim = useClaimInfo(owner, me, dead);

  if (vault.loading) return <Loading rows={3} label="Loading the owner's vault" />;
  if (vault.error) return <ErrorState error={vault.error} onRetry={vault.refetch} />;
  if (!vault.registered || !vault.protocol) {
    return <Empty title="No vault at this address"><p>Check the address with whoever told you about it. It is the owner&rsquo;s wallet address.</p></Empty>;
  }
  const mine = vault.beneficiaries.find((b) => b.wallet === me);
  if (!mine) {
    return <Empty title="Your wallet is not an heir of this vault"><p>Connect the wallet the owner listed, or check the owner&rsquo;s address.</p></Empty>;
  }
  if (!vault.reading) return <Loading rows={2} label="Reading the ledger" />;

  const info = claim.data;
  const vested = info ? share(info.vestedAmount, info.totalEntitlement) : 0;
  const claimed = info ? share(info.alreadyClaimed, info.totalEntitlement) : 0;
  const estimate = (vault.balance * BigInt(mine.allocationBps)) / 10_000n;

  return (
    <div className="role-view">
      <SceneFrame
        className="role-view__scene"
        label={`Your inheritance as coins: ${Math.round(vested * 100)}% vested into the tube, ${Math.round(claimed * 100)}% claimed into your tray`}
        camera={{ position: [0, 0, 8], fov: 40 }}
      >
        <HeirClaim vested={vested} claimed={claimed} flowing={dead && vested < 1} />
      </SceneFrame>

      <div className="role-view__body">
        <div className="role-view__head">
          <PhaseChip reading={vault.reading} />
          <h1>Your share of <Address value={owner} /></h1>
        </div>
        <p className="role-view__why">
          Listed as {mine.name}: {bpsToPercent(mine.allocationBps)} of the vault, which {vestingWords(mine)}.
        </p>

        {!dead && (
          <>
            <dl className="stats">
              <Stat label="At today's balance">{formatXlm(estimate)} <small>XLM</small></Stat>
              <Stat label="Owner silent for">{ledgersToDuration(vault.reading.elapsed)}</Stat>
            </dl>
            <p className="muted">
              The owner is alive. Your share is fixed from the balance on the day a majority of guardians declares them inactive.
            </p>
          </>
        )}

        {dead && (claim.isPending ? <Loading rows={2} label="Loading your claim" />
          : claim.error ? <ErrorState error={claim.error} onRetry={() => void claim.refetch()} />
          : info && <Claim owner={owner} info={info} />)}

        {dead && vault.reading.graceLeft > 0 && (
          <p className="muted role-view__note">
            The owner can still revive the vault for {ledgersToDuration(vault.reading.graceLeft)}. What you have already claimed stays yours.
          </p>
        )}
      </div>
    </div>
  );
}

export default function BeneficiaryPage() {
  const { address } = useWallet();
  const [params, setParams] = useSearchParams();
  const owner = params.get('owner') ?? '';

  return (
    <ConnectGate why="Claims are paid to the wallet the owner listed. Connect it to see what you were left.">
      <div className="role-page">
        <OwnerLookup key={owner} initial={owner} onSubmit={(o) => setParams({ owner: o })} />
        {owner && address ? <Inheritance owner={owner} me={address} /> : (
          <Empty title="Whose vault named you?">
            <p>Paste the owner&rsquo;s Stellar address to see your share, what has vested and what you can claim.</p>
          </Empty>
        )}
      </div>
    </ConnectGate>
  );
}
