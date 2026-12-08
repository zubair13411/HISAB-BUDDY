import type { FeatureManifest } from '../../types';
import { TotalProfitPage } from './TotalProfitPage';

export const profitManifest: FeatureManifest = {
  id: 'profit',
  path: '/profit',
  icon: 'profit',
  labelKey: 'nav.profit',
  component: TotalProfitPage,
  order: 6,
};
