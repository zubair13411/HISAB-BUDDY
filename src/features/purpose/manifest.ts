import type { FeatureManifest } from '../../types';
import { PurposePage } from './PurposePage';

export const purposeManifest: FeatureManifest = {
  id: 'purpose',
  path: '/purpose',
  icon: 'purpose',
  labelKey: 'nav.purpose',
  component: PurposePage,
  order: 7,
};
