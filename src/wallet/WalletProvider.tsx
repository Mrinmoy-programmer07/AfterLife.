import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import type { SwkAppTheme } from '@creit.tech/stellar-wallets-kit';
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

async function startKit() {
  const [{ KitEventType, Networks, StellarWalletsKit }, { defaultModules }] = await Promise.all([
    import('@creit.tech/stellar-wallets-kit'),
    import('@creit.tech/stellar-wallets-kit/modules/utils'),
  ]);
  StellarWalletsKit.init({
    modules: defaultModules(),
    network: config.network === 'mainnet' ? Networks.PUBLIC : Networks.TESTNET,
    theme: themeFromTokens(),
  });
  return { kit: StellarWalletsKit, events: KitEventType };
}

let started: ReturnType<typeof startKit> | null = null;

/**
 * The wallet kit is most of the site's code and only a visitor who connects needs it, so it is
 * fetched on demand, once; a failed fetch may be tried again. Pages with a Connect button call
 * this early, so the click does not wait.
 */
export function loadKit() {
  started ??= startKit().catch((err) => { started = null; throw err; });
  return started;
}

/** Whether the kit remembers a wallet from an earlier visit (its own storage key). */
function remembersWallet() {
  try { return Boolean(localStorage.getItem('@StellarWalletsKit/activeAddress')); } catch { return false; }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const wired = useRef(false);

  /** The kit, reporting its account changes here from its first use. */
  const kitReady = useCallback(async () => {
    const { kit, events } = await loadKit();
    if (!wired.current) {
      wired.current = true;
      kit.on(events.STATE_UPDATED, (e) => setAddress(e.payload.address ?? null));
      kit.on(events.DISCONNECT, () => setAddress(null));
    }
    return kit;
  }, []);

  useEffect(() => {
    if (!remembersWallet()) return;
    kitReady().then((kit) => kit.getAddress()).then(({ address: a }) => a && setAddress(a)).catch(() => {});
  }, [kitReady]);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      let kit;
      try {
        kit = await kitReady();
      } catch {
        toast.error('Could not load the wallet list. Check your connection and try again.');
        return null;
      }
      const { address: a } = await kit.authModal();
      setAddress(a);
      return a;
    } catch {
      return null; // closed the modal
    } finally {
      setConnecting(false);
    }
  }, [kitReady]);

  const disconnect = useCallback(async () => {
    await (await kitReady()).disconnect();
    setAddress(null);
  }, [kitReady]);

  const sign = useCallback(async (txXdr: string) => {
    const { signedTxXdr } = await (await kitReady()).signTransaction(txXdr, {
      networkPassphrase: config.passphrase,
      address: address ?? undefined,
    });
    return signedTxXdr;
  }, [address, kitReady]);

  const value = useMemo(() => ({ address, connecting, connect, disconnect, sign }), [address, connecting, connect, disconnect, sign]);
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside <WalletProvider>');
  return ctx;
}
