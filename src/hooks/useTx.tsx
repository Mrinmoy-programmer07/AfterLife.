import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { explorerLink } from '@/config/network';
import { explain, type Caller } from '@/lib/contract';
import type { Submitted } from '@/lib/soroban';
import { useWallet } from '@/wallet/WalletProvider';

const STAGE_TEXT = {
  simulating: 'Checking with the contract',
  signing: 'Waiting for your wallet',
  submitting: 'Sending to the network',
  confirming: 'Waiting for the ledger',
} as const;

/**
 * Runs one contract transaction with progress in a toast, then refreshes
 * every cached vault query. `busy` names the action in flight, so a page
 * can disable just the control that started it.
 */
export function useTx() {
  const { address, sign } = useWallet();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);

  const run = useCallback(async (label: string, fn: (c: Caller) => Promise<Submitted>): Promise<boolean> => {
    if (!address) {
      toast.error('Connect a wallet first.');
      return false;
    }
    const id = toast.loading(`${label}: ${STAGE_TEXT.simulating}`);
    setBusy(label);
    try {
      const { hash } = await fn({
        address,
        sign,
        onStage: (s) => toast.loading(`${label}: ${STAGE_TEXT[s]}`, { id }),
      });
      toast.success(
        <span>
          {label}: in the ledger.{' '}
          <a href={explorerLink.tx(hash)} target="_blank" rel="noreferrer">View transaction</a>
        </span>,
        { id, duration: 6_000 },
      );
      await qc.invalidateQueries({ queryKey: ['vault'] });
      await qc.invalidateQueries({ queryKey: ['ledger'] });
      return true;
    } catch (err) {
      toast.error(explain(err), { id, duration: 8_000 });
      return false;
    } finally {
      setBusy(null);
    }
  }, [address, sign, qc]);

  return { run, busy };
}
