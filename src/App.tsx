import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Loading } from './components/ui';
import { SakuraTransition } from './design/motion/SakuraTransition';
import { Opening } from './design/motion/Opening';
import { useSmoothScroll } from './design/motion/smooth';
import { loadKit } from './wallet/WalletProvider';

// each page's code loads when it is first visited; the page transition fetches it while the
// petals cover the screen, so the next page is ready when the paper lifts
const PAGES = {
  '/': () => import('./pages/Landing'),
  '/about': () => import('./pages/About'),
  '/owner': () => import('./pages/OwnerPage'),
  '/guardian': () => import('./pages/GuardianPage'),
  '/beneficiary': () => import('./pages/BeneficiaryPage'),
  '/connect': () => import('./pages/ConnectPage'),
};
const preload = (path: string) => PAGES[path as keyof typeof PAGES]?.();
const Landing = lazy(PAGES['/']);
const About = lazy(PAGES['/about']);
const OwnerPage = lazy(PAGES['/owner']);
const GuardianPage = lazy(PAGES['/guardian']);
const BeneficiaryPage = lazy(PAGES['/beneficiary']);
const ConnectPage = lazy(PAGES['/connect']);

const fallback = <div className="container"><Loading rows={2} label="Loading page" /></div>;

export default function App() {
  useSmoothScroll();
  const { pathname } = useLocation();
  // Home and About only tell the story; every other page has a Connect button, so once it has
  // settled the wallet code is fetched ahead of the click
  const connects = pathname !== '/' && pathname !== '/about';
  useEffect(() => {
    if (!connects) return;
    const id = window.setTimeout(() => { loadKit().catch(() => {}); }, 1500);
    return () => window.clearTimeout(id);
  }, [connects]);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <SakuraTransition preload={preload}>
        {(location) => (
          <Suspense fallback={fallback}>
            <Routes location={location}>
              <Route path="/" element={<Landing />} />
              <Route path="/about" element={<About />} />
              <Route path="/owner" element={<OwnerPage />} />
              <Route path="/guardian" element={<GuardianPage />} />
              <Route path="/beneficiary" element={<BeneficiaryPage />} />
              <Route path="/connect" element={<ConnectPage />} />
              {/* the old app screens are gone: choosing a role happens on Connect */}
              <Route path="/app" element={<Navigate to="/connect" replace />} />
              <Route path="*" element={<Navigate to="/connect" replace />} />
            </Routes>
          </Suspense>
        )}
      </SakuraTransition>
      <Opening preload={PAGES['/']} />
      <Toaster
        position="bottom-right"
        toastOptions={{ className: 'toast', duration: 5_000 }}
      />
    </>
  );
}
