import type { FeatureManifest } from '../types';
import { dashboardManifest } from './dashboard/manifest';
import { invoicesManifest } from './invoices/manifest';
import { profitManifest } from './profit/manifest';
import { purposeManifest } from './purpose/manifest';
import { returnsManifest } from './returns/manifest';
import { revenueManifest } from './revenue/manifest';
import { salesManifest } from './sales/manifest';

/**
 * Central feature registry.
 * Sidebar navigation and protected routes are generated from this list.
 * To add a feature: copy `features/_template`, export a FeatureManifest,
 * and append it here.
 */
export const featureRegistry: readonly FeatureManifest[] = [
  dashboardManifest,
  salesManifest,
  invoicesManifest,
  returnsManifest,
  revenueManifest,
  profitManifest,
  purposeManifest,
].sort((a, b) => a.order - b.order);
