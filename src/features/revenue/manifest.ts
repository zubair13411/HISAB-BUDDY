import type { FeatureManifest } from '../../types';
import { TotalRevenuePage } from './TotalRevenuePage';

export const revenueManifest: FeatureManifest = {
  id: 'revenue',
  path: '/revenue',
  icon: 'revenue',
  labelKey: 'nav.revenue',
  component: TotalRevenuePage,
  order: 5,
};
