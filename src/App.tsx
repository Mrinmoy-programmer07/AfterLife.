import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppLayout } from './components/AppLayout';
import { Loading } from './components/ui';
import RolePicker from './pages/RolePicker';

// Three.js only loads on routes that draw a scene
const Landing = lazy(() => import('./pages/Landing'));
const About = lazy(() => import('./pages/About'));
const OwnerPage = lazy(() => import('./pages/OwnerPage'));
const GuardianPage = lazy(() => import('./pages/GuardianPage'));
const BeneficiaryPage = lazy(() => import('./pages/BeneficiaryPage'));
const ConnectPage = lazy(() => import('./pages/ConnectPage'));

const fallback = <div className="container"><Loading rows={2} label="Loading page" /></div>;

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Suspense fallback={fallback}>
        <Routes>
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
      <Toaster
        position="bottom-right"
        toastOptions={{ className: 'toast', duration: 5_000 }}
      />
    </>
  );
}
