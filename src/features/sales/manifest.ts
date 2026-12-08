import type { FeatureManifest } from '../../types';
import { SalesPage } from './SalesPage';

export const salesManifest: FeatureManifest = {
  id: 'sales',
  path: '/sales',
  icon: 'sales',
  labelKey: 'nav.sales',
  component: SalesPage,
  order: 2,
};
