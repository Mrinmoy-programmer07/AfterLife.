import { useWallet } from '@/wallet/WalletProvider';
import { useVault } from '@/hooks/useVault';
import { ConnectGate, ErrorState, Loading } from '@/components/ui';
import { RegisterPanel } from './owner/RegisterPanel';
import { ClockPanel } from './owner/ClockPanel';
import { VaultPanel } from './owner/VaultPanel';

function OwnerDashboard({ owner }: { owner: string }) {
  const vault = useVault(owner);

  if (vault.loading) return <Loading rows={4} label="Loading your vault" />;
  if (vault.error) return <ErrorState error={vault.error} onRetry={vault.refetch} />;
  if (!vault.registered || !vault.protocol) return <RegisterPanel />;
  if (!vault.reading) return <Loading rows={2} label="Reading the ledger" />;

  return (
    <div className="owner">
      <div className="owner__top">
        <ClockPanel protocol={vault.protocol} reading={vault.reading} votes={vault.votes} />
        <VaultPanel protocol={vault.protocol} balance={vault.balance} guardianCount={vault.guardians.length} />
      </div>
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
