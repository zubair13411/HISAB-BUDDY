import { useEffect, useState } from 'react';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorPerf extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInformationLike;
}

export function isLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorPerf;
  if (nav.connection?.saveData) return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) {
    return true;
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) {
    return true;
  }
  return false;
}

export function useIsLowEndDevice(): boolean {
  const [lowEnd, setLowEnd] = useState<boolean>(() => isLowEndDevice());

  useEffect(() => {
    setLowEnd(isLowEndDevice());
  }, []);

  return lowEnd;
}

const prefetchedPaths = new Set<string>();

const ROUTE_PREFETCHERS: Record<string, () => Promise<unknown>> = {
  '/': () => import('../features/landing/LandingPage'),
  '/login': () => import('../auth/Login'),
  '/signup': () => import('../auth/SignUp'),
  '/forgot-password': () => import('../auth/ForgotPassword'),
  '/dashboard': () => import('../features/dashboard/DashboardPage'),
  '/sales': () => import('../features/sales/SalesPage'),
  '/invoices': () => import('../features/invoices/InvoicesPage'),
  '/returns': () => import('../features/returns/ReturnsPage'),
  '/revenue': () => import('../features/revenue/TotalRevenuePage'),
  '/profit': () => import('../features/profit/TotalProfitPage'),
  '/purpose': () => import('../features/purpose/PurposePage'),
};

export function prefetchRoute(path: string): void {
  const normalized = path.startsWith('/sales/') ? '/sales' : path;
  if (prefetchedPaths.has(normalized)) return;
  const loader = ROUTE_PREFETCHERS[normalized];
  if (!loader) return;
  prefetchedPaths.add(normalized);
  void loader().catch(() => {
    prefetchedPaths.delete(normalized);
  });
}

export function scheduleIdlePrefetch(paths: string[]): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const nav = navigator as NavigatorPerf;
  if (nav.connection?.saveData) return () => undefined;

  let cancelled = false;
  const timers: number[] = [];
  const run = () => {
    if (cancelled) return;
    paths.forEach((p, idx) => {
      const id = window.setTimeout(() => {
        if (!cancelled) prefetchRoute(p);
      }, idx * 80);
      timers.push(id);
    });
  };

  if (typeof window.requestIdleCallback === 'function') {
    const idleId = window.requestIdleCallback(run, { timeout: 600 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback(idleId);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }

  const timerId = window.setTimeout(run, 250);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
    timers.forEach((id) => window.clearTimeout(id));
  };
}

export function startWebVitalsLogger(): void {
  if (!import.meta.env.DEV || typeof window === 'undefined') return;
  void import('web-vitals').then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
    const log = (metric: { name: string; value: number; rating?: string }) => {
      console.debug(`[WebVitals] ${metric.name}: ${Math.round(metric.value * 100) / 100} (${metric.rating ?? 'n/a'})`);
    };
    onCLS(log);
    onFCP(log);
    onINP(log);
    onLCP(log);
    onTTFB(log);
  });
}
