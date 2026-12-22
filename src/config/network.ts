/** Network and contract configuration, read once from Vite env. */

export type NetworkName = 'testnet' | 'mainnet';

const PRESETS = {
  testnet: {
    rpcUrl: 'https://soroban-testnet.stellar.org',
    horizonUrl: 'https://horizon-testnet.stellar.org',
    passphrase: 'Test SDF Network ; September 2015',
    explorer: 'https://stellar.expert/explorer/testnet',
  },
  mainnet: {
    rpcUrl: 'https://mainnet.sorobanrpc.com',
    horizonUrl: 'https://horizon.stellar.org',
    passphrase: 'Public Global Stellar Network ; September 2015',
    explorer: 'https://stellar.expert/explorer/public',
  },
} as const;

const env = import.meta.env;
const network: NetworkName = env.VITE_STELLAR_NETWORK === 'mainnet' ? 'mainnet' : 'testnet';
const preset = PRESETS[network];

export const config = {
  network,
  rpcUrl: env.VITE_SOROBAN_RPC_URL || preset.rpcUrl,
  horizonUrl: env.VITE_HORIZON_URL || preset.horizonUrl,
  passphrase: preset.passphrase,
  explorer: preset.explorer,
  contractId: env.VITE_CONTRACT_ID ?? '',
  nativeTokenId: env.VITE_NATIVE_TOKEN_ID ?? '',
  platformWallet: env.VITE_PLATFORM_WALLET ?? '',
} as const;

export const isContractConfigured = /^C[A-Z2-7]{55}$/.test(config.contractId);

export const explorerLink = {
  contract: (id: string) => `${config.explorer}/contract/${id}`,
  account: (id: string) => `${config.explorer}/account/${id}`,
  tx: (hash: string) => `${config.explorer}/tx/${hash}`,
};

/** Protocol constants. Mirror contracts/afterlife/src/lib.rs. */
export const PROTOCOL = {
  SECONDS_PER_LEDGER: 5,
  MIN_THRESHOLD_LEDGERS: 24,
  REVIVE_GRACE_LEDGERS: 120,
  MAX_GUARDIANS: 10,
  MAX_BENEFICIARIES: 20,
  PLATFORM_FEE_BPS: 1_000,
  /** Inactivity share at which the UI warns the owner */
  WARNING_RATIO: 0.7,
} as const;
