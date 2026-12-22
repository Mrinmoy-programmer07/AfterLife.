/**
 * Soroban RPC plumbing: read-only simulation, the sign-and-submit pipeline,
 * and contract event queries. Knows nothing about AfterLife itself.
 */
import {
  Account, BASE_FEE, TransactionBuilder, rpc, xdr,
} from '@stellar/stellar-sdk';
import { config } from '@/config/network';

export const server = new rpc.Server(config.rpcUrl, {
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
export function toError(raw: unknown): Error {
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

/**
 * Contract events whose second topic matches `topic1` (base64 ScVal), newest
 * first. RPC keeps a limited window, so the start ledger steps down until
 * the node accepts it.
 */
export async function contractEvents(contractId: string, topic1: string, limit = 50) {
  const latest = await latestLedger();
  const filters: rpc.Api.EventFilter[] = [
    { type: 'contract', contractIds: [contractId], topics: [['*', topic1]] },
    { type: 'contract', contractIds: [contractId], topics: [['*', topic1, '*']] },
  ];
  let lastError: unknown;
  for (const back of [120_960, 17_280, 2_000]) {
    try {
      const res = await server.getEvents({ startLedger: Math.max(1, latest - back), filters, limit });
      return res.events.slice().reverse();
    } catch (err) {
      lastError = err;
    }
  }
  throw toError(lastError);
}
