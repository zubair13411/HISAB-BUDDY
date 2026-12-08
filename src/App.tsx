import { LazyMotion, MotionConfig } from 'framer-motion';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import { DataProvider } from './data/DataProvider';
import { LanguageProvider } from './i18n/LanguageProvider';
import { PwaUpdatePrompt } from './pwa/PwaUpdatePrompt';
import { AppRoutes } from './routes';

const loadMotionFeatures = () => import('./lib/motionFeatures').then((mod) => mod.default);

export function App() {
  return (
    <LanguageProvider>
      <ErrorBoundary>
        <LazyMotion features={loadMotionFeatures} strict>
          <MotionConfig reducedMotion="user">
            <BrowserRouter>
              <AuthProvider>
                <DataProvider>
                  <ToastProvider>
                    <PwaUpdatePrompt />
                    <AppRoutes />
                  </ToastProvider>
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
