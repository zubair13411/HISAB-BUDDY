import type { FeatureManifest } from '../../types';
import { ReturnsPage } from './ReturnsPage';

export const returnsManifest: FeatureManifest = {
  id: 'returns',
  path: '/returns',
  icon: 'returns',
  labelKey: 'nav.returns',
  component: ReturnsPage,
  order: 4,
};
