import { describe, expect, it } from 'vitest';
import { explain } from './contract';
import { ContractError } from './soroban';

describe('explain', () => {
  it('reads the plain objects the wallet kit throws', () => {
    expect(explain({ code: -4, message: 'The user rejected this request.' })).toBe('You declined the request in your wallet.');
    expect(explain({ code: -1, message: 'Wallet is locked' })).toBe('Wallet is locked');
  });

  it('reads errors, contract codes and bare strings', () => {
    expect(explain(new Error('Failed to fetch'))).toMatch(/Could not reach the Stellar RPC/);
    expect(explain(new ContractError(23, 'Error(Contract, #23)'))).toBe('Enter an amount above zero.');
    expect(explain('something odd')).toBe('something odd');
  });
});
