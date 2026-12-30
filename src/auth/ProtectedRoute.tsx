import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { useT } from '../i18n/LanguageProvider';

const Splash: React.FC = () => {
  const { t } = useT();
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-page px-6 text-center">
      <div className="font-bold tracking-[0.18em] text-text mb-3">
        {t('app.wordmark')}
      </div>
      <div className="w-24 h-px bg-line-strong mb-3" />
      <p className="text-text-muted">{t('app.loading')}</p>
    </div>
  );
};

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return <Splash />;
  }

  if (!user) {
    const redirect = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from: redirect }} />;
  }

  return <>{children}</>;
};

export const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return <Splash />;
  }

  if (user) {
    const state = location.state as { from?: string } | null;
    const rawFrom = state?.from;
    const isSafeRelativePath =
      typeof rawFrom === 'string' &&
      rawFrom.startsWith('/') &&
      !rawFrom.startsWith('//') &&
      !rawFrom.startsWith('/\\');
    const target = isSafeRelativePath ? rawFrom : '/dashboard';
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
};
