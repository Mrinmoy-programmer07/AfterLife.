import { explorerLink } from '@/config/network';
import { formatXlm, ledgersToDuration, shortAddress } from '@/lib/format';
import type { ProtocolEvent } from '@/lib/types';
import { useOwnerEvents } from '@/hooks/useVault';
import { Empty, Loading } from '@/components/ui';
import { ErrorState } from '@/components/vault-ui';

const amount = (v: unknown) => (typeof v === 'bigint' ? `${formatXlm(v)} XLM` : '');
const who = (v: unknown) => (typeof v === 'string' ? shortAddress(v, 6) : '');

const KINDS: Record<string, [string, (v: unknown) => string]> = {
  register: ['Vault created', (v) => `threshold ${ledgersToDuration(Number(v))}`],
  pulse: ['Proof of life', () => ''],
  revived: ['Vault revived', () => 'inside the grace window'],
  threshold: ['Threshold changed', (v) => ledgersToDuration(Number(v))],
  g_add: ['Guardian added', who],
  g_rm: ['Guardian removed', who],
  b_add: ['Heir added', who],
  b_rm: ['Heir removed', who],
  deposit: ['Deposit', amount],
  withdraw: ['Withdrawal', amount],
  vote: ['Guardian voted', who],
  dead: ['Death declared', () => 'vesting started'],
  claim: ['Claim', (v) => `${amount(v)} including the fee`],
};

function describe(e: ProtocolEvent): [string, string] {
  const k = KINDS[e.kind];
  return k ? [k[0], k[1](e.value)] : [e.kind, ''];
}

/** The vault's own history, read from contract events on the ledger. */
export function ActivityPanel({ owner }: { owner: string }) {
  const events = useOwnerEvents(owner);

  return (
    <section className="panel" aria-labelledby="log-head">
      <div className="panel__head">
        <h2 id="log-head">On-chain log</h2>
        <p className="muted">Read from the contract&rsquo;s events. The RPC keeps about a week of them.</p>
      </div>
      {events.isPending ? <Loading rows={3} label="Loading events" />
        : events.error ? <ErrorState error={events.error} onRetry={() => void events.refetch()} />
        : events.data.length === 0 ? <Empty title="No events in the RPC window"><p>Older activity is still on the ledger; the explorer shows it.</p></Empty>
        : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Event</th><th scope="col">Detail</th><th scope="col" className="num">Ledger</th><th scope="col">When</th><th scope="col"><span className="visually-hidden">Transaction</span></th></tr></thead>
              <tbody>
                {events.data.slice(0, 25).map((e) => {
                  const [title, detail] = describe(e);
                  return (
                    <tr key={e.id}>
                      <th scope="row" className="row-name">{title}</th>
                      <td className="muted">{detail}</td>
                      <td className="num">{e.ledger.toLocaleString('en-US')}</td>
                      <td className="muted"><time dateTime={e.closedAt}>{new Date(e.closedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</time></td>
                      <td className="num"><a href={explorerLink.tx(e.txHash)} target="_blank" rel="noreferrer">View</a></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
    </section>
  );
}
