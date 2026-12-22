import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { config, isContractConfigured } from '@/config/network';
import { shortAddress } from '@/lib/format';
import { useWallet } from '@/wallet/WalletProvider';
import { Wordmark } from './Logo';

const ROLES = [
  { to: '/owner', label: 'Owner' },
  { to: '/guardian', label: 'Guardian' },
  { to: '/beneficiary', label: 'Beneficiary' },
];

/** Top bar for the app screens: three destinations need no sidebar. */
export function AppLayout() {
  const { address, connect, disconnect, connecting } = useWallet();
  const { search } = useLocation();
  // keep ?owner= when switching between the guardian and beneficiary views
  const owner = new URLSearchParams(search).get('owner');
  const carry = owner ? `?owner=${owner}` : '';

  return (
    <div className="app">
      <header className="appbar topbar">
        <div className="appbar__inner">
          <Link to="/" className="appbar__home" aria-label="AfterLife home"><Wordmark /></Link>
          <nav aria-label="Role" className="appbar__roles">
            {ROLES.map((r) => (
              <NavLink key={r.to} to={r.to === '/owner' ? r.to : `${r.to}${carry}`} className="appbar__link">
                {r.label}
              </NavLink>
            ))}
          </nav>
          <div className="appbar__end">
            <span className="appbar__net">{config.network === 'mainnet' ? 'Mainnet' : 'Testnet'}</span>
            {address ? (
              <>
                <span className="mono appbar__addr" title={address}>{shortAddress(address)}</span>
                <button type="button" className="btn btn--sm" onClick={() => void disconnect()}>Disconnect</button>
              </>
            ) : (
              <button type="button" className="btn btn--sm btn--primary" onClick={() => void connect()} disabled={connecting} aria-busy={connecting}>
                Connect wallet
              </button>
            )}
          </div>
        </div>
      </header>
      {!isContractConfigured && (
        <p className="banner" role="alert">
          No contract is configured. Set VITE_CONTRACT_ID in .env (scripts/deploy.sh writes it), then restart the dev server.
        </p>
      )}
      <main id="main" className="container app__main">
        <Outlet />
      </main>
    </div>
  );
}
