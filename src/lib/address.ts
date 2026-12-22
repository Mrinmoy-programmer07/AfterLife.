import { StrKey } from '@stellar/stellar-sdk';

/** A G… account address with a valid checksum. Apart from format.ts, which must not bring the SDK along. */
export function isAccountAddress(addr: string): boolean {
  return StrKey.isValidEd25519PublicKey(addr.trim());
}
