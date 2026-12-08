import type { FeatureManifest } from '../../types';
import { DashboardPage } from './DashboardPage';

export const dashboardManifest: FeatureManifest = {
  id: 'dashboard',
  path: '/dashboard',
  icon: 'dashboard',
  labelKey: 'nav.dashboard',
  component: DashboardPage,
  order: 1,
};
