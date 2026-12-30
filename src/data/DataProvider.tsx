import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import {
  COLLECTION_BUSINESSES,
  SUBCOLLECTION_INVOICES,
  SUBCOLLECTION_RETURNS,
  SUBCOLLECTION_SALES,
} from '../constants';
import { getDb, handleFirestoreError, OperationType } from '../lib/firebase';
import { editWithHistory } from '../lib/history';
import type {
  InvoiceRecord,
  Platform,
  ReturnRecord,
  SaleRecord,
  SyncState,
} from '../types';
import { deriveSyncState, useOnlineStatus } from './useSyncStatus';

export interface SaleInput {
  platform: Platform;
  customerName: string;
  phone: string;
  address: string;
  productName: string;
  sellingPrice: number;
  profit: number;
}

export interface InvoiceInput {
  invoiceNo: string;
  parcelId: string;
  customerName: string;
  phone: string;
  city: string;
  district: string;
  thana: string;
  fullAddress: string;
  amountToPay: number;
}

export interface ReturnInput {
  productName: string;
  customerName: string;
  phone: string;
  productAmount: number;
  profitLost: number;
  reason: string;
  linkedSaleId?: string;
}

interface DataContextValue {
  sales: SaleRecord[];
  invoices: InvoiceRecord[];
  returns: ReturnRecord[];
  loading: boolean;
  error: string | null;
  syncState: SyncState;
  isOnline: boolean;
  hasPendingWrites: boolean;
  addSale: (input: SaleInput) => Promise<string>;
  updateSale: (existing: SaleRecord, input: SaleInput) => Promise<boolean>;
  addInvoice: (input: InvoiceInput) => Promise<InvoiceRecord>;
  updateInvoice: (existing: InvoiceRecord, input: InvoiceInput) => Promise<boolean>;
  addReturn: (input: ReturnInput) => Promise<string>;
  updateReturn: (existing: ReturnRecord, input: ReturnInput) => Promise<boolean>;
}

const DataContext = createContext<DataContextValue | null>(null);

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date();
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const isOnline = useOnlineStatus();

  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [returns, setReturns] = useState<ReturnRecord[]>([]);

  const [salesLoaded, setSalesLoaded] = useState(false);
  const [invoicesLoaded, setInvoicesLoaded] = useState(false);
  const [returnsLoaded, setReturnsLoaded] = useState(false);

  const [salesPending, setSalesPending] = useState(false);
  const [invoicesPending, setInvoicesPending] = useState(false);
  const [returnsPending, setReturnsPending] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setSales([]);
      setInvoices([]);
      setReturns([]);
      setSalesLoaded(true);
      setInvoicesLoaded(true);
      setReturnsLoaded(true);
      setSalesPending(false);
      setInvoicesPending(false);
      setReturnsPending(false);
      setError(null);
      return;
    }

    setSalesLoaded(false);
    setInvoicesLoaded(false);
    setReturnsLoaded(false);
    setError(null);

    let active = true;
    let unsubSales: (() => void) | undefined;
    let unsubInvoices: (() => void) | undefined;
    let unsubReturns: (() => void) | undefined;

    const salesPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_SALES}`;
    const invoicesPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_INVOICES}`;
    const returnsPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_RETURNS}`;

    void Promise.all([import('firebase/firestore'), getDb()]).then(
      ([{ collection, limit, onSnapshot, query, where }, db]) => {
        if (!active) return;

        const salesQuery = query(
          collection(db, salesPath),
          where('ownerId', '==', uid),
          limit(2000),
        );
        const invoicesQuery = query(
          collection(db, invoicesPath),
          where('ownerId', '==', uid),
          limit(2000),
        );
        const returnsQuery = query(
          collection(db, returnsPath),
          where('ownerId', '==', uid),
          limit(2000),
        );

        unsubSales = onSnapshot(
          salesQuery,
          { includeMetadataChanges: true },
          (snapshot) => {
            setSalesPending(snapshot.metadata.hasPendingWrites);
            const rows: SaleRecord[] = snapshot.docs
              .map((d) => {
                const data = d.data({ serverTimestamps: 'estimate' });
                return {
                  id: d.id,
                  ownerId: String(data.ownerId ?? uid),
                  platform: (data.platform as Platform) ?? 'facebook',
                  customerName: String(data.customerName ?? ''),
                  phone: String(data.phone ?? ''),
                  address: String(data.address ?? ''),
                  productName: String(data.productName ?? ''),
                  sellingPrice: Number(data.sellingPrice ?? 0),
                  profit: Number(data.profit ?? 0),
                  createdAt: toDate(data.createdAt),
                  updatedAt: toDate(data.updatedAt),
                  revision: typeof data.revision === 'number' ? data.revision : 1,
                  hasPendingWrites: d.metadata.hasPendingWrites,
                };
              })
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
            setSales(rows);
            setSalesLoaded(true);
          },
          (err) => {
            setError(err.message);
            setSalesLoaded(true);
            console.error('Sales listener failed:', err);
          },
        );

        unsubInvoices = onSnapshot(
          invoicesQuery,
          { includeMetadataChanges: true },
          (snapshot) => {
            setInvoicesPending(snapshot.metadata.hasPendingWrites);
            const rows: InvoiceRecord[] = snapshot.docs
              .map((d) => {
                const data = d.data({ serverTimestamps: 'estimate' });
                return {
                  id: d.id,
                  ownerId: String(data.ownerId ?? uid),
                  invoiceNo: String(data.invoiceNo ?? ''),
                  parcelId: String(data.parcelId ?? ''),
                  customerName: String(data.customerName ?? ''),
                  phone: String(data.phone ?? ''),
                  city: String(data.city ?? ''),
                  district: String(data.district ?? ''),
                  thana: String(data.thana ?? ''),
                  fullAddress: String(data.fullAddress ?? ''),
                  amountToPay: Number(data.amountToPay ?? 0),
                  createdAt: toDate(data.createdAt),
                  updatedAt: toDate(data.updatedAt),
                  revision: typeof data.revision === 'number' ? data.revision : 1,
                  hasPendingWrites: d.metadata.hasPendingWrites,
                };
              })
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
            setInvoices(rows);
            setInvoicesLoaded(true);
          },
          (err) => {
            setError(err.message);
            setInvoicesLoaded(true);
            console.error('Invoice listener failed:', err);
          },
        );

        unsubReturns = onSnapshot(
          returnsQuery,
          { includeMetadataChanges: true },
          (snapshot) => {
            setReturnsPending(snapshot.metadata.hasPendingWrites);
            const rows: ReturnRecord[] = snapshot.docs
              .map((d) => {
                const data = d.data({ serverTimestamps: 'estimate' });
                return {
                  id: d.id,
                  ownerId: String(data.ownerId ?? uid),
                  productName: String(data.productName ?? ''),
                  customerName: String(data.customerName ?? ''),
                  phone: String(data.phone ?? ''),
                  productAmount: Number(data.productAmount ?? 0),
                  profitLost: Number(data.profitLost ?? 0),
                  reason: String(data.reason ?? ''),
                  linkedSaleId: typeof data.linkedSaleId === 'string' ? data.linkedSaleId : undefined,
                  createdAt: toDate(data.createdAt),
                  updatedAt: toDate(data.updatedAt),
                  revision: typeof data.revision === 'number' ? data.revision : 1,
                  hasPendingWrites: d.metadata.hasPendingWrites,
                };
              })
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
            setReturns(rows);
            setReturnsLoaded(true);
          },
          (err) => {
            setError(err.message);
            setReturnsLoaded(true);
            console.error('Returns listener failed:', err);
          },
        );
      },
    ).catch((err: unknown) => {
      if (!active) return;
      setError(err instanceof Error ? err.message : String(err));
      setSalesLoaded(true);
      setInvoicesLoaded(true);
      setReturnsLoaded(true);
      console.error('Unable to initialise Firestore data listeners:', err);
    });

    return () => {
      active = false;
      unsubSales?.();
      unsubInvoices?.();
      unsubReturns?.();
    };
  }, [authReady, uid]);

  const addSale = useCallback(
    async (input: SaleInput): Promise<string> => {
      if (!uid) throw new Error('Not authenticated');
      const [{ collection, doc, serverTimestamp, setDoc }, db] = await Promise.all([
        import('firebase/firestore'),
        getDb(),
      ]);
      const salesPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_SALES}`;
      const ref = doc(collection(db, salesPath));
      try {
        await setDoc(ref, {
          ownerId: uid,
          platform: input.platform,
          customerName: input.customerName,
          phone: input.phone,
          address: input.address,
          productName: input.productName,
          sellingPrice: input.sellingPrice,
          profit: input.profit,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          revision: 1,
        });
        return ref.id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${salesPath}/${ref.id}`);
      }
    },
    [uid],
  );

  const updateSale = useCallback(
    async (existing: SaleRecord, input: SaleInput): Promise<boolean> => {
      if (!uid) throw new Error('Not authenticated');
      const salesPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_SALES}`;
      return editWithHistory({
        collectionPath: salesPath,
        id: existing.id,
        ownerId: uid,
        editorUid: uid,
        revisionFrom: existing.revision,
        before: {
          platform: existing.platform,
          customerName: existing.customerName,
          phone: existing.phone,
          address: existing.address,
          productName: existing.productName,
          sellingPrice: existing.sellingPrice,
          profit: existing.profit,
        },
        changes: {
          platform: input.platform,
          customerName: input.customerName,
          phone: input.phone,
          address: input.address,
          productName: input.productName,
          sellingPrice: input.sellingPrice,
          profit: input.profit,
        },
      });
    },
    [uid],
  );

  const addInvoice = useCallback(
    async (input: InvoiceInput): Promise<InvoiceRecord> => {
      if (!uid) throw new Error('Not authenticated');
      const [{ collection, doc, serverTimestamp, setDoc }, db] = await Promise.all([
        import('firebase/firestore'),
        getDb(),
      ]);
      const invoicesPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_INVOICES}`;
      const ref = doc(collection(db, invoicesPath));
      const now = new Date();
      const invoiceNo = input.invoiceNo.trim();
      const parcelId = input.parcelId.trim();
      try {
        await setDoc(ref, {
          ownerId: uid,
          invoiceNo,
          parcelId,
          customerName: input.customerName,
          phone: input.phone,
          city: input.city,
          district: input.district,
          thana: input.thana,
          fullAddress: input.fullAddress,
          amountToPay: input.amountToPay,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          revision: 1,
        });
        return {
          id: ref.id,
          ownerId: uid,
          invoiceNo,
          parcelId,
          customerName: input.customerName,
          phone: input.phone,
          city: input.city,
          district: input.district,
          thana: input.thana,
          fullAddress: input.fullAddress,
          amountToPay: input.amountToPay,
          createdAt: now,
          updatedAt: now,
          revision: 1,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${invoicesPath}/${ref.id}`);
      }
    },
    [uid],
  );

  const updateInvoice = useCallback(
    async (existing: InvoiceRecord, input: InvoiceInput): Promise<boolean> => {
      if (!uid) throw new Error('Not authenticated');
      const invoicesPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_INVOICES}`;
      return editWithHistory({
        collectionPath: invoicesPath,
        id: existing.id,
        ownerId: uid,
        editorUid: uid,
        revisionFrom: existing.revision,
        before: {
          invoiceNo: existing.invoiceNo ?? '',
          parcelId: existing.parcelId ?? '',
          customerName: existing.customerName,
          phone: existing.phone,
          city: existing.city,
          district: existing.district,
          thana: existing.thana,
          fullAddress: existing.fullAddress,
          amountToPay: existing.amountToPay,
        },
        changes: {
          invoiceNo: input.invoiceNo.trim(),
          parcelId: input.parcelId.trim(),
          customerName: input.customerName,
          phone: input.phone,
          city: input.city,
          district: input.district,
          thana: input.thana,
          fullAddress: input.fullAddress,
          amountToPay: input.amountToPay,
        },
      });
    },
    [uid],
  );

  const addReturn = useCallback(
    async (input: ReturnInput): Promise<string> => {
      if (!uid) throw new Error('Not authenticated');
      const [{ collection, doc, serverTimestamp, setDoc }, db] = await Promise.all([
        import('firebase/firestore'),
        getDb(),
      ]);
      const returnsPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_RETURNS}`;
      const ref = doc(collection(db, returnsPath));
      const payload: Record<string, unknown> = {
        ownerId: uid,
        productName: input.productName,
        customerName: input.customerName,
        phone: input.phone,
        productAmount: input.productAmount,
        profitLost: input.profitLost,
        reason: input.reason,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        revision: 1,
      };
      if (input.linkedSaleId && input.linkedSaleId.trim()) {
        payload.linkedSaleId = input.linkedSaleId.trim();
      }
      try {
        await setDoc(ref, payload);
        return ref.id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${returnsPath}/${ref.id}`);
      }
    },
    [uid],
  );

  const updateReturn = useCallback(
    async (existing: ReturnRecord, input: ReturnInput): Promise<boolean> => {
      if (!uid) throw new Error('Not authenticated');
      const returnsPath = `${COLLECTION_BUSINESSES}/${uid}/${SUBCOLLECTION_RETURNS}`;
      const beforeObj: Record<string, unknown> = {
        productName: existing.productName,
        customerName: existing.customerName,
        phone: existing.phone,
        productAmount: existing.productAmount,
        profitLost: existing.profitLost,
        reason: existing.reason,
      };
      const changesObj: Record<string, unknown> = {
        productName: input.productName,
        customerName: input.customerName,
        phone: input.phone,
        productAmount: input.productAmount,
        profitLost: input.profitLost,
        reason: input.reason,
      };
      const nextLinkedSaleId = input.linkedSaleId?.trim() || null;
      if (existing.linkedSaleId || nextLinkedSaleId) {
        beforeObj.linkedSaleId = existing.linkedSaleId ?? null;
        changesObj.linkedSaleId = nextLinkedSaleId;
      }

      return editWithHistory({
        collectionPath: returnsPath,
        id: existing.id,
        ownerId: uid,
        editorUid: uid,
        revisionFrom: existing.revision,
        before: beforeObj,
        changes: changesObj,
      });
    },
    [uid],
  );

  const hasPendingWrites = salesPending || invoicesPending || returnsPending;
  const syncState = deriveSyncState(isOnline, hasPendingWrites);
  const loading = Boolean(uid) && (!salesLoaded || !invoicesLoaded || !returnsLoaded);

  const value = useMemo<DataContextValue>(
    () => ({
      sales,
      invoices,
      returns,
      loading,
      error,
      syncState,
      isOnline,
      hasPendingWrites,
      addSale,
      updateSale,
      addInvoice,
      updateInvoice,
      addReturn,
      updateReturn,
    }),
    [
      sales,
      invoices,
      returns,
      loading,
      error,
      syncState,
      isOnline,
      hasPendingWrites,
      addSale,
      updateSale,
      addInvoice,
      updateInvoice,
      addReturn,
      updateReturn,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData must be used inside DataProvider');
  }
  return ctx;
}
