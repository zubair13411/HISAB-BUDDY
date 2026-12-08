import type { TranslationKey } from '../i18n/en';
import type { FeatureIconName } from '../types';

export interface NavItem {
  id: string;
  path: string;
  icon: FeatureIconName;
  labelKey: TranslationKey;
  order: number;
}

/**
 * Lightweight navigation metadata without static page component imports.
 * Keeps route chunks strictly lazy-loaded so /login only ships React, router, and Firebase Auth.
 */
export const navRegistry: readonly NavItem[] = [
  { id: 'dashboard', path: '/dashboard', icon: 'dashboard', labelKey: 'nav.dashboard', order: 1 },
  { id: 'sales', path: '/sales', icon: 'sales', labelKey: 'nav.sales', order: 2 },
  { id: 'invoices', path: '/invoices', icon: 'invoices', labelKey: 'nav.invoices', order: 3 },
  { id: 'returns', path: '/returns', icon: 'returns', labelKey: 'nav.returns', order: 4 },
  { id: 'revenue', path: '/revenue', icon: 'revenue', labelKey: 'nav.revenue', order: 5 },
  { id: 'profit', path: '/profit', icon: 'profit', labelKey: 'nav.profit', order: 6 },
  { id: 'purpose', path: '/purpose', icon: 'purpose', labelKey: 'nav.purpose', order: 7 },
];
