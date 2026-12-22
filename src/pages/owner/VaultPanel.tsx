import { useState, type FormEvent } from 'react';
import { actions } from '@/lib/contract';
import { bpsToPercent, formatXlm, parseXlm } from '@/lib/format';
import type { Protocol } from '@/lib/types';
import { useTx } from '@/hooks/useTx';
import { Stat } from '@/components/ui';

/** The XLM in the vault, and moving it in or out. */
export function VaultPanel({ protocol, balance, guardianCount }: { protocol: Protocol; balance: bigint; guardianCount: number }) {
  const { run, busy } = useTx();
  const [mode, setMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const dead = protocol.isDead;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const stroops = parseXlm(amount);
    if (!stroops) { setError('Enter an amount in XLM, up to 7 decimals.'); return; }
    if (mode === 'withdraw' && stroops > balance) { setError(`The vault holds ${formatXlm(balance, 7)} XLM.`); return; }
    setError('');
    const label = mode === 'deposit' ? 'Deposit' : 'Withdraw';
    const ok = await run(label, (c) => (mode === 'deposit' ? actions.deposit(c, stroops) : actions.withdraw(c, stroops)));
    if (ok) setAmount('');
  };

  const unallocated = 10_000 - protocol.totalAllocationBps;

  return (
    <section className="vault" aria-labelledby="vault-head">
      <h2 id="vault-head">Vault</h2>
      <dl className="stats">
        <Stat label="Balance">{formatXlm(balance)} <small>XLM</small></Stat>
        <Stat label="Guardians">{guardianCount}</Stat>
        <Stat label="Allocated to heirs" note={unallocated > 0 ? `${bpsToPercent(unallocated)} stays unclaimed` : undefined}>
          {bpsToPercent(protocol.totalAllocationBps)}
        </Stat>
      </dl>

      {dead ? (
        <p className="muted">The vault is frozen while death is declared. Deposits and withdrawals reopen if you revive it.</p>
      ) : (
        <form className="vault__form" onSubmit={submit} noValidate>
          <fieldset className="seg">
            <legend>Direction</legend>
            <input type="radio" id="mode-in" name="mode" value="deposit" checked={mode === 'deposit'} onChange={() => setMode('deposit')} />
            <label htmlFor="mode-in">Deposit</label>
            <input type="radio" id="mode-out" name="mode" value="withdraw" checked={mode === 'withdraw'} onChange={() => setMode('withdraw')} />
            <label htmlFor="mode-out">Withdraw</label>
          </fieldset>
          <div className="field vault__amount">
            <label htmlFor="amount">Amount in XLM</label>
            <div className="lookup__row">
              <input
                id="amount" name="amount" className="input" inputMode="decimal" autoComplete="off"
                value={amount} onChange={(e) => setAmount(e.target.value)}
                aria-invalid={error ? 'true' : undefined} aria-describedby="amount-help"
              />
              <button type="submit" className="btn btn--sm" disabled={busy !== null} aria-busy={busy === 'Deposit' || busy === 'Withdraw'}>
                {mode === 'deposit' ? 'Deposit' : 'Withdraw'}
              </button>
            </div>
            <p id="amount-help" className="help" data-tone={error ? 'error' : undefined} aria-live="polite">{error}</p>
          </div>
        </form>
      )}
    </section>
  );
}
