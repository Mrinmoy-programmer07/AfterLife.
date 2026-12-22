import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppLayout } from './components/AppLayout';
import { Loading } from './components/ui';
import RolePicker from './pages/RolePicker';
import { SakuraTransition } from './design/motion/SakuraTransition';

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
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <SakuraTransition preload={preload}>
        {(location) => (
          <Suspense fallback={fallback}>
            <Routes location={location}>
              <Route path="/" element={<Landing />} />
              <Route path="/about" element={<About />} />
              <Route path="/guardian" element={<GuardianPage />} />
              <Route path="/beneficiary" element={<BeneficiaryPage />} />
              <Route path="/connect" element={<ConnectPage />} />
              <Route element={<AppLayout />}>
                <Route path="/app" element={<RolePicker />} />
                <Route path="/owner" element={<OwnerPage />} />
                <Route path="*" element={<RolePicker />} />
              </Route>
            </Routes>
          </Suspense>
        )}
      </SakuraTransition>
      <Toaster
        position="bottom-right"
        toastOptions={{ className: 'toast', duration: 5_000 }}
      />
    </>
  );
}
