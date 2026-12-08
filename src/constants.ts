import type { Platform } from './types';

export const APP_NAME = 'HISAB BUDDY';

export const COLLECTION_BUSINESSES = 'businesses';
export const SUBCOLLECTION_SALES = 'sales';
export const SUBCOLLECTION_INVOICES = 'invoices';
export const SUBCOLLECTION_RETURNS = 'returns';
export const SUBCOLLECTION_HISTORY = 'history';

export const PLATFORMS: readonly Platform[] = [
  'tiktok',
  'facebook',
  'website',
  'instagram',
  'whatsapp',
] as const;

export const DHAKA_TIMEZONE = 'Asia/Dhaka';

export const MAX_MONEY = 99_999_999;
export const MIN_MONEY = -99_999_999;

export const PAGE_SIZE = 50;

export const LANGUAGE_STORAGE_KEY = 'hisab_buddy_lang';
export const EMAIL_BANNER_DISMISSED_KEY = 'hisab_buddy_verify_banner_dismissed';

export const COLORS = {
  black: '#000000',
  frenchBeige: '#AD7D56',
  rodeoDust: '#CDB49E',
  page: '#F0E9E2',
  card: '#F8F4F0',
  soft: '#E6DACF',
  line: '#D9C9B8',
  lineStrong: '#CDB49E',
  text: '#0B0B0B',
  textMuted: '#5E5348',
  textOnBlack: '#F0E9E2',
  mutedOnBlack: '#CDB49E',
  error: '#9B3B33',
} as const;

export const CHART_COLORS = {
  series1: '#000000',
  series2: '#AD7D56',
  series3: '#CDB49E',
  series4: '#E6DACF',
  grid: '#D9C9B8',
  text: '#0B0B0B',
  textMuted: '#5E5348',
} as const;
