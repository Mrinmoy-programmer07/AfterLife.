import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Loading } from './components/ui';
import { SakuraTransition } from './design/motion/SakuraTransition';
import { Opening } from './design/motion/Opening';
import { useSmoothScroll } from './design/motion/smooth';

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
