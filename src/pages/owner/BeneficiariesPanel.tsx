import { useState, type FormEvent } from 'react';
import { PROTOCOL } from '@/config/network';
import { actions } from '@/lib/contract';
import { bpsToPercent, formatXlm, ledgersToDuration, percentToBps } from '@/lib/format';
import { isAccountAddress } from '@/lib/address';
import type { Beneficiary, Protocol, VestingType } from '@/lib/types';
import { useTx } from '@/hooks/useTx';
import { useWallet } from '@/wallet/WalletProvider';
import { Address, Empty } from '@/components/ui';
import { DurationField, toLedgers, type Duration } from '@/components/DurationField';

export function BeneficiariesPanel({ protocol, beneficiaries, frozen }: { protocol: Protocol; beneficiaries: Beneficiary[]; frozen: boolean }) {
  const { address } = useWallet();
  const { run, busy } = useTx();
  const [name, setName] = useState('');
  const [wallet, setWallet] = useState('');
  const [share, setShare] = useState('');
  const [vesting, setVesting] = useState<VestingType>('Linear');
  const [term, setTerm] = useState<Duration>({ value: '10', unit: 'minutes' });
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);

  const free = 10_000 - protocol.totalAllocationBps;
  const full = beneficiaries.length >= PROTOCOL.MAX_BENEFICIARIES || free <= 0;

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const w = wallet.trim();
    const bps = percentToBps(share);
    const ledgers = toLedgers(term);
    if (!name.trim()) return setError('Give this heir a name you will recognise.');
    if (!isAccountAddress(w)) return setError('That is not a valid Stellar account.');
    if (w === address) return setError('You cannot name your own wallet as an heir.');
    if (beneficiaries.some((b) => b.wallet === w)) return setError('That wallet is already an heir.');
    if (!bps) return setError('Enter a share between 0.01 and 100 percent.');
    if (bps > free) return setError(`Only ${bpsToPercent(free)} is left to allocate.`);
    if (ledgers < 1) return setError('Enter a vesting term.');
    setError('');
    const ok = await run('Add heir', (c) => actions.addBeneficiary(c, {
      name: name.trim(), wallet: w, allocationBps: bps, vestingType: vesting, durationLedgers: ledgers,
    }));
    if (ok) { setName(''); setWallet(''); setShare(''); }
  };

  const remove = (b: Beneficiary) => {
    if (confirming !== b.wallet) return setConfirming(b.wallet);
    setConfirming(null);
    void run('Remove heir', (c) => actions.removeBeneficiary(c, b.wallet));
  };

  return (
    <section className="panel" aria-labelledby="heirs-head">
      <div className="panel__head">
        <h2 id="heirs-head">Heirs</h2>
        <p className="muted">
          {bpsToPercent(protocol.totalAllocationBps)} allocated. {free > 0 ? `${bpsToPercent(free)} is unallocated and stays in the vault.` : 'The whole vault is allocated.'}
        </p>
      </div>

      {beneficiaries.length === 0 ? (
        <Empty title="No heirs yet">
          <p>Name who receives your XLM and how it vests after death is declared.</p>
        </Empty>
      ) : (
        <div className="table-wrap">
          <table role="table" className="table">
            <thead role="rowgroup">
              <tr role="row"><th role="columnheader" scope="col">Name</th><th role="columnheader" scope="col">Wallet</th><th role="columnheader" scope="col" className="num">Share</th><th role="columnheader" scope="col">Vesting</th><th role="columnheader" scope="col" className="num">Claimed</th><th role="columnheader" scope="col"><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody role="rowgroup">
              {beneficiaries.map((b) => (
                <tr role="row" key={b.wallet}>
                  <th role="rowheader" scope="row" className="row-name">{b.name}</th>
                  <td role="cell" data-label="Wallet"><Address value={b.wallet} /></td>
                  <td role="cell" className="num" data-label="Share">{bpsToPercent(b.allocationBps)}</td>
                  <td role="cell" data-label="Vesting">{b.vestingType === 'Linear' ? 'Gradually over' : 'All at once after'} {ledgersToDuration(b.vestingDurationLedgers)}</td>
                  <td role="cell" className="num" data-label="Claimed">{formatXlm(b.amountClaimed)} XLM</td>
                  <td role="cell" className="num">
                    <button type="button" className="btn btn--sm btn--danger" disabled={frozen || busy !== null} onClick={() => remove(b)}>
                      {confirming === b.wallet ? 'Confirm remove' : 'Remove'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!frozen && !full && (
        <form className="addrow addrow--heir" onSubmit={add} noValidate>
          <div className="field">
            <label htmlFor="b-name">Name</label>
            <input id="b-name" className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </div>
          <div className="field addrow__wide">
            <label htmlFor="b-wallet">Stellar address</label>
            <input id="b-wallet" className="input input--mono" value={wallet} onChange={(e) => setWallet(e.target.value)} placeholder="G…" spellCheck={false} autoComplete="off" autoCapitalize="characters" autoCorrect="off" aria-invalid={error ? 'true' : undefined} aria-describedby="b-help" />
          </div>
          <div className="field">
            <label htmlFor="b-share">Share, %</label>
            <input id="b-share" className="input" inputMode="decimal" value={share} onChange={(e) => setShare(e.target.value)} placeholder={bpsToPercent(free).replace('%', '')} autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="b-vesting">Vesting</label>
            <select id="b-vesting" className="select" value={vesting} onChange={(e) => setVesting(e.target.value as VestingType)}>
              <option value="Linear">Gradually</option>
              <option value="Cliff">All at once</option>
            </select>
          </div>
          <DurationField label="Over" value={term} onChange={setTerm} />
          <button type="submit" className="btn btn--sm addrow__btn" disabled={busy !== null} aria-busy={busy === 'Add heir'}>Add heir</button>
          <p id="b-help" className="help addrow__help" data-tone={error ? 'error' : undefined} aria-live="polite">{error}</p>
        </form>
      )}
    </section>
  );
}
