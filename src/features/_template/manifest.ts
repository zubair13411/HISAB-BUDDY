import type { FeatureManifest } from '../../types';
import { TemplatePage } from './TemplatePage';

export const templateManifest: FeatureManifest = {
  id: 'template',
  path: '/template',
  icon: 'template',
  labelKey: 'nav.template',
  component: TemplatePage,
  order: 99,
};
