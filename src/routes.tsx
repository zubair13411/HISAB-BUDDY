import React, { Suspense, useEffect } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './auth/AuthProvider';
import { PublicOnlyRoute } from './auth/ProtectedRoute';
import { LanguageToggle } from './components/layout/LanguageToggle';
import { Button } from './components/ui/Button';
import { navRegistry } from './features/navRegistry';
import { useT } from './i18n/LanguageProvider';

const LazyLandingPage = React.lazy(() =>
  import('./features/landing/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const LazyLogin = React.lazy(() =>
  import('./auth/Login').then((m) => ({ default: m.Login })),
);
const LazySignUp = React.lazy(() =>
  import('./auth/SignUp').then((m) => ({ default: m.SignUp })),
);
const LazyForgotPassword = React.lazy(() =>
  import('./auth/ForgotPassword').then((m) => ({ default: m.ForgotPassword })),
);
const LazyShell = React.lazy(() =>
  import('./components/layout/Shell').then((m) => ({ default: m.Shell })),
);

const LazyDashboardPage = React.lazy(() =>
  import('./features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const LazySalesPage = React.lazy(() =>
  import('./features/sales/SalesPage').then((m) => ({ default: m.SalesPage })),
);
const LazyInvoicesPage = React.lazy(() =>
  import('./features/invoices/InvoicesPage').then((m) => ({ default: m.InvoicesPage })),
);
const LazyReturnsPage = React.lazy(() =>
  import('./features/returns/ReturnsPage').then((m) => ({ default: m.ReturnsPage })),
);
const LazyRevenuePage = React.lazy(() =>
  import('./features/revenue/TotalRevenuePage').then((m) => ({ default: m.TotalRevenuePage })),
);
const LazyProfitPage = React.lazy(() =>
  import('./features/profit/TotalProfitPage').then((m) => ({ default: m.TotalProfitPage })),
);
const LazyPurposePage = React.lazy(() =>
  import('./features/purpose/PurposePage').then((m) => ({ default: m.PurposePage })),
);

const LAZY_FEATURE_MAP: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  dashboard: LazyDashboardPage,
  sales: LazySalesPage,
  invoices: LazyInvoicesPage,
  returns: LazyReturnsPage,
  revenue: LazyRevenuePage,
  profit: LazyProfitPage,
  purpose: LazyPurposePage,
};

const RouteFallback: React.FC = () => (
  <div className="space-y-4 py-4">
    <div className="h-8 w-48 rounded-[12px] bg-soft animate-pulse" />
    <div className="h-48 w-full rounded-[16px] bg-soft animate-pulse" />
  </div>
);

const PublicFallback: React.FC = () => (
  <div className="min-h-dvh flex flex-col items-center justify-center bg-page px-6 text-center">
    <div className="font-bold tracking-[0.22em] text-text mb-3">HISAB BUDDY</div>
    <div className="w-24 h-px bg-line-strong" />
  </div>
);

const ShellRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Suspense fallback={<PublicFallback />}>
    <LazyShell>
      <Suspense fallback={<RouteFallback />}>{children}</Suspense>
    </LazyShell>
  </Suspense>
);

const NotFoundPage: React.FC = () => {
  const { lang, t } = useT();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = `${t('notFound.title')} · ${t('app.wordmark')}`;
  }, [lang, t]);

  return (
    <div className="min-h-dvh bg-page flex flex-col items-center justify-center px-4 text-center">
      <LanguageToggle floating />
      <div className="max-w-md w-full rounded-[16px] bg-card border border-line p-7 shadow-card space-y-4">
        <div className="font-bold tracking-[0.16em] text-text-muted">404</div>
        <h1 className="font-bold text-text">{t('notFound.title')}</h1>
        <p className="text-text-muted">{t('notFound.body')}</p>
        <div className="pt-2">
          <Button
            variant="primary"
            onClick={() => navigate(user ? '/dashboard' : '/')}
          >
            {user ? t('notFound.goHome') : t('overview.navOverview')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicOnlyRoute>
            <Suspense fallback={<PublicFallback />}>
              <LazyLandingPage />
            </Suspense>
          </PublicOnlyRoute>
        }
      />

      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Suspense fallback={<PublicFallback />}>
              <LazyLogin />
            </Suspense>
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicOnlyRoute>
            <Suspense fallback={<PublicFallback />}>
              <LazySignUp />
            </Suspense>
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicOnlyRoute>
            <Suspense fallback={<PublicFallback />}>
              <LazyForgotPassword />
            </Suspense>
          </PublicOnlyRoute>
        }
      />

      {navRegistry.map((feature) => {
        const Comp = LAZY_FEATURE_MAP[feature.id];
        if (!Comp) return null;
        return (
          <Route
            key={feature.id}
            path={feature.path}
            element={
              <ShellRoute>
                <Comp />
              </ShellRoute>
            }
          />
        );
      })}

      <Route
        path="/sales/:platform"
        element={
          <ShellRoute>
            <LazySalesPage />
          </ShellRoute>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
