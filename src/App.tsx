import { LazyMotion, MotionConfig } from 'framer-motion';
import React, { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { GuestGateProvider } from './auth/GuestGate';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import { DataProvider } from './data/DataProvider';
import { LanguageProvider } from './i18n/LanguageProvider';
import { PwaUpdatePrompt } from './pwa/PwaUpdatePrompt';
import { AppRoutes } from './routes';

const loadMotionFeatures = () => import('./lib/motionFeatures').then((mod) => mod.default);

const CanonicalSync: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const cleanUrl = `${window.location.origin}${pathname}`;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = cleanUrl;
    const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (ogUrl) ogUrl.content = cleanUrl;
  }, [pathname]);

  return null;
};

export function App() {
  return (
    <LanguageProvider>
      <ErrorBoundary>
        <LazyMotion features={loadMotionFeatures} strict>
          <MotionConfig reducedMotion="user">
            <BrowserRouter>
              <CanonicalSync />
              <AuthProvider>
                <DataProvider>
                  <GuestGateProvider>
                    <ToastProvider>
                      <PwaUpdatePrompt />
                      <AppRoutes />
                    </ToastProvider>
                  </GuestGateProvider>
                </DataProvider>
              </AuthProvider>
            </BrowserRouter>
          </MotionConfig>
        </LazyMotion>
      </ErrorBoundary>
    </LanguageProvider>
  );
}

export default App;
