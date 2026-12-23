/**
 * Soroban RPC plumbing: read-only simulation, the sign-and-submit pipeline,
 * and contract event queries. Knows nothing about AfterLife itself.
 */
import {
  Account, BASE_FEE, TransactionBuilder, rpc, xdr,
} from '@stellar/stellar-sdk';
import { config } from '@/config/network';

const server = new rpc.Server(config.rpcUrl, {
  allowHttp: config.rpcUrl.startsWith('http://'),
});

/** Any valid public key: simulation never loads the source account. */
const SIMULATION_SOURCE = 'GDMZTVFVYFJHBABTPEAOQSMKVUA2UOAYLPWVZSO334KCE3B2GHSPP6DE';

/** A failure raised by the contract itself, carrying its error code. */
export class ContractError extends Error {
  constructor(public readonly code: number, raw: string) {
    super(raw);
    this.name = 'ContractError';
  }
}

/** Pulls `Error(Contract, #8)` out of a simulation or result message. */
function toError(raw: unknown): Error {
  const text = typeof raw === 'string' ? raw : raw instanceof Error ? raw.message : JSON.stringify(raw);
  const m = /Error\(Contract, #(\d+)\)/.exec(text);
  return m ? new ContractError(Number(m[1]), text) : new Error(text);
}

function build(source: Account, op: xdr.Operation) {
  return new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: config.passphrase })
    .addOperation(op)
    .setTimeout(60)
    .build();
}

/** Simulates a read-only call and returns its return value. */
export async function simulateRead(op: xdr.Operation): Promise<xdr.ScVal | undefined> {
  const sim = await server.simulateTransaction(build(new Account(SIMULATION_SOURCE, '0'), op));
  if (rpc.Api.isSimulationError(sim)) throw toError(sim.error);
  return sim.result?.retval;
}

export type Signer = (txXdr: string) => Promise<string>;

export interface Submitted {
  hash: string;
  returnValue?: xdr.ScVal;
}

/**
 * Simulate, assemble, sign with the wallet, submit and wait for the ledger.
 * `onStage` lets the UI say where a transaction is ("Waiting for signature").
 */
export async function invoke(
  op: xdr.Operation,
  source: string,
  sign: Signer,
  onStage?: (stage: 'simulating' | 'signing' | 'submitting' | 'confirming') => void,
): Promise<Submitted> {
  let account: Account;
  try {
    account = await server.getAccount(source);
  } catch {
    throw new Error(
      config.network === 'testnet'
        ? 'This account does not exist on testnet yet. Fund it with Friendbot, then try again.'
        : 'This account does not exist on the network yet. Send it some XLM first.',
    );
  }

  onStage?.('simulating');
  const tx = build(account, op);
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw toError(sim.error);
  if (rpc.Api.isSimulationRestore(sim)) {
    throw new Error('Part of this vault\'s storage was archived. Restore it with the Stellar CLI, then try again.');
  }
  const prepared = rpc.assembleTransaction(tx, sim).build();

  onStage?.('signing');
  const signedXdr = await sign(prepared.toXDR());
  const signed = TransactionBuilder.fromXDR(signedXdr, config.passphrase);

  onStage?.('submitting');
  const sent = await server.sendTransaction(signed);
  if (sent.status === 'ERROR') throw toError(sent.errorResult?.toXDR('base64') ?? 'Submission rejected');
  if (sent.status === 'TRY_AGAIN_LATER') throw new Error('The network is busy. Try again in a few seconds.');

  onStage?.('confirming');
  const res = await server.pollTransaction(sent.hash, { attempts: 30, sleepStrategy: () => 1_000 });
  if (res.status === rpc.Api.GetTransactionStatus.SUCCESS) {
    return { hash: sent.hash, returnValue: res.returnValue };
  }
  if (res.status === rpc.Api.GetTransactionStatus.FAILED) {
    throw toError(`Transaction ${sent.hash} failed on the ledger`);
  }
  throw new Error(`Still waiting for transaction ${sent.hash}. Check the explorer before retrying.`);
}

export async function latestLedger(): Promise<number> {
  return (await server.getLatestLedger()).sequence;
}

/** The RPC searches at most this many ledgers per request, and says nothing about the rest. */
const EVENT_SPAN = 10_000;

/** Pages of events whose ledgers have all closed: they can no longer change. */
const closedPages = new Map<string, rpc.Api.EventResponse[]>();

/**
 * Every event the RPC still keeps (about a week) whose second topic is `topic1`, newest first.
 * Read in fixed pages side by side; only the page still filling is asked for again.
 */
export async function contractEvents(contractId: string, topic1: string) {
  const { latestLedger: latest, oldestLedger: oldest } = await server.getHealth();
  const filters: rpc.Api.EventFilter[] = [
    { type: 'contract', contractIds: [contractId], topics: [['*', topic1]] },
    { type: 'contract', contractIds: [contractId], topics: [['*', topic1, '*']] },
  ];
  const page = async (start: number) => {
    const key = `${contractId}:${topic1}:${start}`;
    const kept = closedPages.get(key);
    if (kept) return kept;
    // the oldest ledgers are dropped as we ask, so stay a little clear of the edge
    const { events } = await server.getEvents({ startLedger: Math.max(start, oldest + 10), filters, limit: 1_000 });
    const own = events.filter((e) => e.ledger < start + EVENT_SPAN);
    if (start + EVENT_SPAN <= latest) closedPages.set(key, own);
    return own;
  };
  const starts: number[] = [];
  for (let at = Math.floor(latest / EVENT_SPAN) * EVENT_SPAN; at + EVENT_SPAN > oldest + 10; at -= EVENT_SPAN) starts.push(at);
  try {
    return (await Promise.all(starts.map(page))).flatMap((events) => events.slice().reverse());
  } catch (err) {
    throw toError(err);
  }
}
