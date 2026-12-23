import { useState, type FormEvent } from 'react';
import { PROTOCOL } from '@/config/network';
import { actions } from '@/lib/contract';
import { isAccountAddress } from '@/lib/address';
import type { Guardian, VoteStatus } from '@/lib/types';
import { useTx } from '@/hooks/useTx';
import { useWallet } from '@/wallet/WalletProvider';
import { Address, Empty } from '@/components/ui';

export function GuardiansPanel({ guardians, votes, frozen }: { guardians: Guardian[]; votes: VoteStatus; frozen: boolean }) {
  const { address } = useWallet();
  const { run, busy } = useTx();
  const [name, setName] = useState('');
  const [wallet, setWallet] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);
  const full = guardians.length >= PROTOCOL.MAX_GUARDIANS;

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const w = wallet.trim();
    if (!name.trim()) return setError('Give this guardian a name you will recognise.');
    if (!isAccountAddress(w)) return setError('That is not a valid Stellar account.');
    if (w === address) return setError('You cannot guard your own vault.');
    if (guardians.some((g) => g.wallet === w)) return setError('That wallet is already a guardian.');
    setError('');
    if (await run('Add guardian', (c) => actions.addGuardian(c, name.trim(), w))) { setName(''); setWallet(''); }
  };

  const remove = (g: Guardian) => {
    if (confirming !== g.wallet) return setConfirming(g.wallet);
    setConfirming(null);
    void run('Remove guardian', (c) => actions.removeGuardian(c, g.wallet));
  };

  return (
    <section className="panel" aria-labelledby="guardians-head">
      <div className="panel__head">
        <h2 id="guardians-head">Guardians</h2>
        <p className="muted">
          A majority of them ({votes.required} of {guardians.length || 0}) can declare you inactive once your threshold passes. They never touch the XLM.
        </p>
      </div>

      {guardians.length === 0 ? (
        <Empty title="No guardians yet">
          <p>Until you add one, nobody can declare you inactive and your heirs can never claim.</p>
        </Empty>
      ) : (
        <div className="table-wrap">
          <table role="table" className="table">
            <thead role="rowgroup">
              <tr role="row"><th role="columnheader" scope="col">Name</th><th role="columnheader" scope="col">Wallet</th><th role="columnheader" scope="col">This round</th><th role="columnheader" scope="col">Lock</th><th role="columnheader" scope="col"><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody role="rowgroup">
              {guardians.map((g) => (
                <tr role="row" key={g.wallet}>
                  <th role="rowheader" scope="row" className="row-name">{g.name}</th>
                  <td role="cell" data-label="Wallet"><Address value={g.wallet} /></td>
                  <td role="cell" data-label="This round">{votes.voters.includes(g.wallet) ? 'Voted' : <span className="muted">No vote</span>}</td>
                  <td role="cell" data-label="Lock">
                    <span className={g.isFixed ? undefined : 'muted'}>{g.isFixed ? 'Locked' : 'Removable'}</span>{' '}
                    <button
                      type="button" className="link" disabled={frozen || busy !== null}
                      aria-label={`${g.isFixed ? 'Unlock' : 'Lock'} ${g.name}`}
                      onClick={() => void run(g.isFixed ? 'Unlock guardian' : 'Lock guardian', (c) => actions.setGuardianFixed(c, g.wallet, !g.isFixed))}
                    >
                      {g.isFixed ? 'Unlock' : 'Lock'}
                    </button>
                  </td>
                  <td role="cell" className="num">
                    <button type="button" className="btn btn--sm btn--danger" disabled={frozen || g.isFixed || busy !== null} onClick={() => remove(g)}>
                      {confirming === g.wallet ? 'Confirm remove' : 'Remove'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!frozen && !full && (
        <form className="addrow" onSubmit={add} noValidate>
          <div className="field">
            <label htmlFor="g-name">Name</label>
            <input id="g-name" className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </div>
          <div className="field addrow__wide">
            <label htmlFor="g-wallet">Stellar address</label>
            <input id="g-wallet" className="input input--mono" value={wallet} onChange={(e) => setWallet(e.target.value)} placeholder="G…" spellCheck={false} autoComplete="off" autoCapitalize="characters" autoCorrect="off" aria-invalid={error ? 'true' : undefined} aria-describedby="g-help" />
          </div>
          <button type="submit" className="btn btn--sm addrow__btn" disabled={busy !== null} aria-busy={busy === 'Add guardian'}>Add guardian</button>
          <p id="g-help" className="help addrow__help" data-tone={error ? 'error' : undefined} aria-live="polite">{error}</p>
        </form>
      )}
      {full && <p className="muted">You have the maximum of {PROTOCOL.MAX_GUARDIANS} guardians.</p>}
    </section>
  );
}
