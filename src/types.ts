import type { Timestamp } from 'firebase/firestore';
import type { ComponentType } from 'react';
import type { TranslationKey } from './i18n/en';

export type Language = 'en' | 'bn';

export type Platform = 'tiktok' | 'facebook' | 'website' | 'instagram' | 'whatsapp';

export type TimestampLike = Timestamp | Date | { seconds: number; nanoseconds: number } | null | undefined;

export interface BusinessProfile {
  id: string;
  ownerId: string;
  businessName: string;
  ownerName: string;
  email: string;
  preferredLanguage: Language;
  createdAt: Date;
  updatedAt: Date;
}

export interface SaleRecord {
  id: string;
  ownerId: string;
  platform: Platform;
  customerName: string;
  phone: string;
  address: string;
  productName: string;
  sellingPrice: number;
  profit: number;
  createdAt: Date;
  updatedAt: Date;
  revision: number;
  hasPendingWrites?: boolean;
}

export interface InvoiceRecord {
  id: string;
  ownerId: string;
  invoiceNo: string;
  parcelId: string;
  customerName: string;
  phone: string;
  city: string;
  district: string;
  thana: string;
  fullAddress: string;
  amountToPay: number;
  createdAt: Date;
  updatedAt: Date;
  revision: number;
  hasPendingWrites?: boolean;
}

export interface ReturnRecord {
  id: string;
  ownerId: string;
  productName: string;
  customerName: string;
  phone: string;
  productAmount: number;
  profitLost: number;
  reason: string;
  linkedSaleId?: string;
  createdAt: Date;
  updatedAt: Date;
  revision: number;
  hasPendingWrites?: boolean;
}

export interface HistoryEntry {
  id: string;
  ownerId: string;
  editorUid: string;
  editedAt: Date;
  revisionFrom: number;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  changedFields: string[];
}

export type SyncState = 'synced' | 'saving' | 'offline';

export type FeatureIconName =
  | 'dashboard'
  | 'sales'
  | 'invoices'
  | 'returns'
  | 'revenue'
  | 'profit'
  | 'purpose'
  | 'template';

export interface FeatureManifest {
  id: string;
  path: string;
  icon: FeatureIconName;
  labelKey: TranslationKey;
  component: ComponentType;
  order: number;
}
