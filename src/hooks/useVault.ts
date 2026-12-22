import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { isContractConfigured } from '@/config/network';
import { ownerEvents, views } from '@/lib/contract';
import { isAccountAddress } from '@/lib/address';
import { derive } from '@/lib/protocolState';
import { latestLedger } from '@/lib/soroban';

/** A ledger closes about every 5 s; polling at that pace keeps timers honest. */
function useLedger(enabled: boolean) {
  return useQuery({
    queryKey: ['ledger'],
    queryFn: latestLedger,
    enabled,
    refetchInterval: 5_000,
    staleTime: 4_000,
  });
}

const POLL = 15_000;

/**
 * Everything a dashboard needs about one owner's vault, plus the derived
 * state machine reading. Queries share the ['vault', owner] prefix so a
 * transaction can refresh them all at once.
 */
export function useVault(owner: string | null | undefined) {
  const enabled = Boolean(owner) && isAccountAddress(owner!) && isContractConfigured;
  const key = ['vault', owner] as const;
  const opts = { enabled, refetchInterval: POLL };

  const protocol = useQuery({ ...opts, queryKey: [...key, 'protocol'], queryFn: () => views.protocol(owner!) });
  const registered = Boolean(protocol.data);
  const ledger = useLedger(enabled && registered);
  const more = { ...opts, enabled: enabled && registered };

  const guardians = useQuery({ ...more, queryKey: [...key, 'guardians'], queryFn: () => views.guardians(owner!) });
  const beneficiaries = useQuery({ ...more, queryKey: [...key, 'beneficiaries'], queryFn: () => views.beneficiaries(owner!) });
  const balance = useQuery({ ...more, queryKey: [...key, 'balance'], queryFn: () => views.balance(owner!) });
  const votes = useQuery({
    ...more,
    enabled: more.enabled && guardians.isSuccess,
    queryKey: [...key, 'votes', guardians.data?.length],
    queryFn: () => views.voteStatus(owner!, guardians.data?.length ?? 0),
  });

  const reading = useMemo(() => {
    if (!protocol.data || !ledger.data) return null;
    return derive(protocol.data, ledger.data, votes.data, beneficiaries.data);
  }, [protocol.data, ledger.data, votes.data, beneficiaries.data]);

  const error = protocol.error ?? guardians.error ?? beneficiaries.error ?? balance.error ?? votes.error ?? null;

  return {
    enabled,
    /** First load: nothing to show yet */
    loading: enabled && (protocol.isPending || (registered && (guardians.isPending || beneficiaries.isPending || balance.isPending))),
    error,
    registered,
    protocol: protocol.data ?? null,
    guardians: guardians.data ?? [],
    beneficiaries: beneficiaries.data ?? [],
    balance: balance.data ?? 0n,
    votes: votes.data ?? { voters: [], required: 1 },
    ledger: ledger.data ?? 0,
    reading,
    refetch: () => { void protocol.refetch(); void guardians.refetch(); void beneficiaries.refetch(); void balance.refetch(); void votes.refetch(); },
  };
}

export function useClaimInfo(owner: string | null | undefined, beneficiary: string | null | undefined, dead: boolean) {
  return useQuery({
    queryKey: ['vault', owner, 'claim', beneficiary],
    queryFn: () => views.claimable(owner!, beneficiary!),
    enabled: dead && Boolean(owner && beneficiary) && isContractConfigured,
    refetchInterval: 10_000,
  });
}

export function useOwnerEvents(owner: string | null | undefined) {
  return useQuery({
    queryKey: ['vault', owner, 'events'],
    queryFn: () => ownerEvents(owner!),
    enabled: Boolean(owner) && isAccountAddress(owner!) && isContractConfigured,
    refetchInterval: 30_000,
  });
}
