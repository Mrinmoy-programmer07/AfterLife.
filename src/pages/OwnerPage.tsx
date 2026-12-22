import { useWallet } from '@/wallet/WalletProvider';
import { useVault } from '@/hooks/useVault';
import { ConnectGate, ErrorState, Loading } from '@/components/ui';
import { RegisterPanel } from './owner/RegisterPanel';
import { ClockPanel } from './owner/ClockPanel';
import { VaultPanel } from './owner/VaultPanel';
import { GuardiansPanel } from './owner/GuardiansPanel';
import { BeneficiariesPanel } from './owner/BeneficiariesPanel';
import { ThresholdPanel } from './owner/ThresholdPanel';
import { ActivityPanel } from './owner/ActivityPanel';

function OwnerDashboard({ owner }: { owner: string }) {
  const vault = useVault(owner);

  if (vault.loading) return <Loading rows={4} label="Loading your vault" />;
  if (vault.error) return <ErrorState error={vault.error} onRetry={vault.refetch} />;
  if (!vault.registered || !vault.protocol) return <RegisterPanel />;
  if (!vault.reading) return <Loading rows={2} label="Reading the ledger" />;

  return (
    <div className="owner">
      <div className="owner__top">
        <ClockPanel protocol={vault.protocol} reading={vault.reading} votes={vault.votes} ledger={vault.ledger} />
        <VaultPanel protocol={vault.protocol} balance={vault.balance} guardianCount={vault.guardians.length} />
      </div>
      <GuardiansPanel guardians={vault.guardians} votes={vault.votes} frozen={vault.protocol.isDead} />
      <BeneficiariesPanel protocol={vault.protocol} beneficiaries={vault.beneficiaries} frozen={vault.protocol.isDead} />
      <ThresholdPanel protocol={vault.protocol} />
      <ActivityPanel owner={owner} />
    </div>
  );
}

export default function OwnerPage() {
  const { address } = useWallet();
  return (
    <ConnectGate why="Your wallet address is your vault. Connect it to see the clock, the balance and your heirs.">
      {address && <OwnerDashboard owner={address} />}
    </ConnectGate>
  );
}
