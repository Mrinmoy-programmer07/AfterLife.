import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { KitEventType, Networks, StellarWalletsKit, type SwkAppTheme } from '@creit.tech/stellar-wallets-kit';
import { defaultModules } from '@creit.tech/stellar-wallets-kit/modules/utils';
import { config } from '@/config/network';

interface WalletState {
  address: string | null;
  connecting: boolean;
  connect: () => Promise<string | null>;
  disconnect: () => Promise<void>;
  sign: (txXdr: string) => Promise<string>;
}

const WalletContext = createContext<WalletState | null>(null);

/** The kit's modal is themed from the page's own CSS tokens. */
function themeFromTokens(): SwkAppTheme {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    background: v('--color-paper'),
    'background-secondary': v('--color-paper-2'),
    'foreground-strong': v('--color-ink'),
    foreground: v('--color-ink-2'),
    'foreground-secondary': v('--color-muted'),
    primary: v('--color-accent'),
    'primary-foreground': v('--color-accent-ink'),
    transparent: 'transparent',
    lighter: v('--color-paper-3'),
    light: v('--color-paper-2'),
    'light-gray': v('--color-paper-3'),
    gray: v('--color-muted'),
    danger: v('--color-error'),
    border: v('--color-rule'),
    shadow: 'none',
    'border-radius': v('--radius-well'),
    'font-family': v('--font-body'),
  };
}

let initialised = false;
function initKit() {
  if (initialised) return;
  StellarWalletsKit.init({
    modules: defaultModules(),
    network: config.network === 'mainnet' ? Networks.PUBLIC : Networks.TESTNET,
    theme: themeFromTokens(),
  });
  initialised = true;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    initKit();
    const offState = StellarWalletsKit.on(KitEventType.STATE_UPDATED, (e) => setAddress(e.payload.address ?? null));
    const offDisconnect = StellarWalletsKit.on(KitEventType.DISCONNECT, () => setAddress(null));
    // Restore a session the kit remembers
    StellarWalletsKit.getAddress().then(({ address: a }) => a && setAddress(a)).catch(() => {});
    return () => { offState(); offDisconnect(); };
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      const { address: a } = await StellarWalletsKit.authModal();
      setAddress(a);
      return a;
    } catch {
      return null; // closed the modal
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    await StellarWalletsKit.disconnect();
    setAddress(null);
  }, []);

  const sign = useCallback(async (txXdr: string) => {
    const { signedTxXdr } = await StellarWalletsKit.signTransaction(txXdr, {
      networkPassphrase: config.passphrase,
      address: address ?? undefined,
    });
    return signedTxXdr;
  }, [address]);

  const value = useMemo(() => ({ address, connecting, connect, disconnect, sign }), [address, connecting, connect, disconnect, sign]);
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside <WalletProvider>');
  return ctx;
}
