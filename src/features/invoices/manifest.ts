import type { FeatureManifest } from '../../types';
import { InvoicesPage } from './InvoicesPage';

export const invoicesManifest: FeatureManifest = {
  id: 'invoices',
  path: '/invoices',
  icon: 'invoices',
  labelKey: 'nav.invoices',
  component: InvoicesPage,
  order: 3,
};
