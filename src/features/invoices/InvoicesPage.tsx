import { Download, Eye, History, Pencil, Plus, Printer } from 'lucide-react';
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { useGuestGate } from '../../auth/GuestGate';
import { Receipt, type ReceiptData } from '../../components/Receipt';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { HistoryPanel } from '../../components/ui/HistoryPanel';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Reveal } from '../../components/ui/Reveal';
import { useToast } from '../../components/ui/Toast';
import {
  COLLECTION_BUSINESSES,
  PAGE_SIZE,
  SUBCOLLECTION_INVOICES,
} from '../../constants';
import { useData } from '../../data/DataProvider';
import type { TranslationKey } from '../../i18n/en';
import {
  formatDateTime,
  formatMoney,
  toAsciiDigits,
} from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';
import { exportReceiptPng } from '../../lib/exportReceipt';
import { useRegisterUnsaved } from '../../lib/unsavedRegistry';
import { useWindowedSlice } from '../../lib/useWindowedSlice';
import {
  extractFieldErrors,
  invoiceSchema,
  parseLocalizedMoney,
} from '../../lib/validators';
import type { InvoiceRecord } from '../../types';

interface InvoiceFormState {
  invoiceNo: string;
  parcelId: string;
  customerName: string;
  city: string;
  district: string;
  thana: string;
  fullAddress: string;
  phone: string;
  amountToPay: string;
}

const EMPTY_FORM: InvoiceFormState = {
  invoiceNo: '',
  parcelId: '',
  customerName: '',
  city: '',
  district: '',
  thana: '',
  fullAddress: '',
  phone: '',
  amountToPay: '',
};

const DRAFT_KEY = 'hisab_buddy_invoice_draft';

function readDraft(): InvoiceFormState {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_FORM;
    const parsed = JSON.parse(raw) as Partial<InvoiceFormState>;
    return {
      invoiceNo: parsed.invoiceNo ?? '',
      parcelId: parsed.parcelId ?? '',
      customerName: parsed.customerName ?? '',
      city: parsed.city ?? '',
      district: parsed.district ?? '',
      thana: parsed.thana ?? '',
      fullAddress: parsed.fullAddress ?? '',
      phone: parsed.phone ?? '',
      amountToPay: parsed.amountToPay ?? '',
    };
  } catch {
    return EMPTY_FORM;
  }
}

export const InvoicesPage: React.FC = () => {
  const { lang, t } = useT();
  const { user, business } = useAuth();
  const { isGuest, ensureSignedIn } = useGuestGate();
  const { invoices, loading, addInvoice, updateInvoice } = useData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const desktopTableRef = useRef<HTMLDivElement>(null);
  const mobileListRef = useRef<HTMLDivElement>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord | null>(null);
  const [form, setForm] = useState<InvoiceFormState>(EMPTY_FORM);
  const [initialSnapshot, setInitialSnapshot] = useState<InvoiceFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, TranslationKey>>({});
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);

  const [viewInvoice, setViewInvoice] = useState<InvoiceRecord | null>(null);
  const [historyInvoiceId, setHistoryInvoiceId] = useState<string | null>(null);
  const [fallbackImageUrl, setFallbackImageUrl] = useState<string | null>(null);

  const formReceiptExportRef = useRef<HTMLDivElement | null>(null);
  const viewReceiptExportRef = useRef<HTMLDivElement | null>(null);
  const rowExportRef = useRef<HTMLDivElement | null>(null);
  const [rowReceiptTarget, setRowReceiptTarget] = useState<InvoiceRecord | null>(null);

  useEffect(() => {
    if (!formOpen || activeInvoice) return;
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {
      // Ignore
    }
  }, [form, formOpen, activeInvoice]);

  const isDirty = useMemo(() => {
    return (
      form.invoiceNo !== initialSnapshot.invoiceNo ||
      form.parcelId !== initialSnapshot.parcelId ||
      form.customerName !== initialSnapshot.customerName ||
      form.city !== initialSnapshot.city ||
      form.district !== initialSnapshot.district ||
      form.thana !== initialSnapshot.thana ||
      form.fullAddress !== initialSnapshot.fullAddress ||
      form.phone !== initialSnapshot.phone ||
      form.amountToPay !== initialSnapshot.amountToPay
    );
  }, [form, initialSnapshot]);

  useRegisterUnsaved('invoice-modal', formOpen && isDirty);

  useEffect(() => {
    if (!formOpen || !isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [formOpen, isDirty]);

  const openNewInvoiceModal = () => {
    const draft = readDraft();
    setActiveInvoice(null);
    setForm(draft);
    setInitialSnapshot(EMPTY_FORM);
    setErrors({});
    setFormOpen(true);
  };

  const openEditInvoiceModal = (inv: InvoiceRecord) => {
    const prefill: InvoiceFormState = {
      invoiceNo: inv.invoiceNo ?? '',
      parcelId: inv.parcelId ?? '',
      customerName: inv.customerName,
      city: inv.city,
      district: inv.district,
      thana: inv.thana,
      fullAddress: inv.fullAddress,
      phone: inv.phone,
      amountToPay: String(inv.amountToPay),
    };
    setActiveInvoice(inv);
    setForm(prefill);
    setInitialSnapshot(prefill);
    setErrors({});
    setFormOpen(true);
  };

  const requestCloseForm = () => {
    if (saving || exporting) return;
    if (isDirty) {
      setUnsavedConfirmOpen(true);
    } else {
      setFormOpen(false);
    }
  };

  const confirmDiscardForm = () => {
    setUnsavedConfirmOpen(false);
    setFormOpen(false);
    if (!activeInvoice) {
      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }
    }
  };

  const validateField = (field: keyof InvoiceFormState) => {
    const parsed = invoiceSchema.safeParse(form);
    if (parsed.success) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      return;
    }
    const errMap = extractFieldErrors(parsed.error);
    setErrors((prev) => {
      const next = { ...prev };
      if (errMap[field]) next[field] = errMap[field];
      else delete next[field];
      return next;
    });
  };

  const ensureSaved = async (showNoChangesToast = false): Promise<InvoiceRecord | null> => {
    const parsed = invoiceSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      return null;
    }

    if (!ensureSignedIn()) {
      return null;
    }

    setErrors({});
    setSaving(true);
    try {
      if (activeInvoice) {
        const changed = await updateInvoice(activeInvoice, parsed.data);
        const updatedRecord: InvoiceRecord = {
          ...activeInvoice,
          ...parsed.data,
          updatedAt: new Date(),
        };
        if (changed) {
          setActiveInvoice(updatedRecord);
          setInitialSnapshot(form);
          showToast('invoices.updatedToast', 'success');
        } else if (showNoChangesToast) {
          showToast('validation.noChanges', 'error');
        }
        return updatedRecord;
      }

      const created = await addInvoice(parsed.data);
      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }
      setActiveInvoice(created);
      setInitialSnapshot(form);
      showToast('invoices.savedToast', 'success');
      return created;
    } catch {
      showToast('auth.err.unknown', 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || exporting) return;
    await ensureSaved(true);
  };

  const triggerPrintNode = (inv: InvoiceRecord) => {
    setRowReceiptTarget(inv);
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.print();
      }, 60);
    });
  };

  const handleFormPrint = async () => {
    if (saving || exporting) return;
    if (isGuest) {
      const previewTarget: InvoiceRecord = {
        id: 'preview-draft',
        ownerId: 'preview-demo',
        invoiceNo: form.invoiceNo.trim(),
        parcelId: form.parcelId.trim(),
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        district: form.district.trim(),
        thana: form.thana.trim(),
        fullAddress: form.fullAddress.trim(),
        amountToPay: parseLocalizedMoney(form.amountToPay) ?? 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        revision: 1,
      };
      triggerPrintNode(previewTarget);
      return;
    }
    let target = activeInvoice;
    if (!target || isDirty) {
      target = await ensureSaved();
      if (!target) return;
    }
    triggerPrintNode(target);
  };

  const runDownloadOnNode = async (node: HTMLElement | null, invoiceNo: string) => {
    if (!node) return;
    setExporting(true);
    try {
      const res = await exportReceiptPng(node, invoiceNo);
      if (res.downloaded) {
        showToast('invoices.downloadedToast', 'success');
      } else {
        setFallbackImageUrl(res.dataUrl);
        showToast('invoices.downloadSafariHint', 'success');
      }
    } catch {
      showToast('invoices.downloadError', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleFormDownload = async () => {
    if (saving || exporting) return;
    if (isGuest) {
      await runDownloadOnNode(
        formReceiptExportRef.current,
        form.invoiceNo.trim() || form.parcelId.trim() || form.customerName.trim() || 'preview',
      );
      return;
    }
    let target = activeInvoice;
    if (!target || isDirty) {
      target = await ensureSaved();
      if (!target) return;
      await new Promise((r) => window.setTimeout(r, 80));
    }
    await runDownloadOnNode(
      formReceiptExportRef.current,
      target.invoiceNo || target.parcelId || target.customerName,
    );
  };

  const handleRowDownload = async (inv: InvoiceRecord) => {
    if (exporting) return;
    setRowReceiptTarget(inv);
    await new Promise((r) => window.setTimeout(r, 100));
    await runDownloadOnNode(
      rowExportRef.current,
      inv.invoiceNo || inv.parcelId || inv.customerName,
    );
  };

  const businessName = business?.businessName || t('app.wordmark');

  const liveReceiptData: ReceiptData = useMemo(() => {
    const parsedAmount = parseLocalizedMoney(form.amountToPay);
    return {
      businessName,
      invoiceNo: form.invoiceNo.trim(),
      parcelId: form.parcelId.trim(),
      date: activeInvoice?.createdAt ?? new Date(),
      customerName: form.customerName.trim(),
      phone: form.phone.trim(),
      fullAddress: form.fullAddress.trim(),
      thana: form.thana.trim(),
      district: form.district.trim(),
      city: form.city.trim(),
      amountToPay: parsedAmount ?? 0,
    };
  }, [businessName, activeInvoice, form]);

  const filteredInvoices = useMemo(() => {
    const needle = toAsciiDigits(deferredSearch).trim().toLowerCase();
    if (!needle) return invoices;
    return invoices.filter((inv) => {
      const hay = `${inv.invoiceNo} ${inv.parcelId} ${inv.customerName} ${inv.phone}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [invoices, deferredSearch]);

  const visibleInvoices = filteredInvoices.slice(0, visibleLimit);
  const hasMore = filteredInvoices.length > visibleLimit;
  const desktopWin = useWindowedSlice(desktopTableRef, visibleInvoices.length, 68, 100);
  const mobileWin = useWindowedSlice(mobileListRef, visibleInvoices.length, 220, 100);
  const desktopRows = visibleInvoices.slice(desktopWin.start, desktopWin.end);
  const mobileRows = visibleInvoices.slice(mobileWin.start, mobileWin.end);
  const invoicesCollectionPath = user
    ? `${COLLECTION_BUSINESSES}/${user.uid}/${SUBCOLLECTION_INVOICES}`
    : '';

  const printSource = rowReceiptTarget ?? viewInvoice ?? activeInvoice;

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h1 className="font-bold text-text">{t('invoices.title')}</h1>
            <p className="text-text-muted">{t('invoices.help')}</p>
          </div>
          <Button variant="primary" onClick={openNewInvoiceModal}>
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>{t('invoices.newInvoiceBtn')}</span>
          </Button>
        </div>
      </Reveal>

      <div className="w-full max-w-sm">
        <Input
          type="search"
          aria-label={t('app.search')}
          placeholder={t('invoices.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-[16px] bg-soft animate-pulse" />
          ))}
        </div>
      ) : visibleInvoices.length === 0 ? (
        search ? (
          <EmptyState title={t('invoices.noMatches')} body={t('invoices.emptyBody')} />
        ) : (
          <EmptyState
            title={t('invoices.emptyTitle')}
            body={t('invoices.emptyBody')}
            actionLabel={t('invoices.newInvoiceBtn')}
            onAction={openNewInvoiceModal}
          />
        )
      ) : (
        <>
          {/* Desktop table */}
          <div ref={desktopTableRef} className="hidden md:block rounded-[16px] bg-card border border-line shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-black text-text-on-black">
                    <th className="py-3.5 px-4 font-bold">{t('receipt.invoiceNo')}</th>
                    <th className="py-3.5 px-4 font-bold">{t('app.date')}</th>
                    <th className="py-3.5 px-4 font-bold">{t('invoices.customerName')}</th>
                    <th className="py-3.5 px-4 font-bold">{t('invoices.phone')}</th>
                    <th className="py-3.5 px-4 font-bold text-right">{t('invoices.amountToPay')}</th>
                    <th className="py-3.5 px-4 font-bold text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {desktopWin.topPadding > 0 && (
                    <tr aria-hidden="true">
                      <td colSpan={6} style={{ height: desktopWin.topPadding }} />
                    </tr>
                  )}
                  {desktopRows.map((inv) => (
                    <tr
                      key={inv.id}
                      className="group odd:bg-card even:bg-page hover:bg-soft transition-colors"
                    >
                      <td className="py-3.5 px-4 font-bold tabular-nums text-text max-w-[200px]">
                        <div className="break-all">{inv.invoiceNo || '—'}</div>
                        {inv.parcelId && (
                          <div className="font-normal text-text-muted break-all mt-0.5">
                            {t('receipt.parcelId')}: {inv.parcelId}
                          </div>
                        )}
                        {inv.revision > 1 && (
                          <span className="inline-block mt-1 rounded-[6px] bg-french-beige text-black px-2 py-0.5 font-bold">
                            {t('app.edited')}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-text-muted whitespace-nowrap">
                        {formatDateTime(inv.createdAt, lang)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-text transition-all duration-150 group-hover:tracking-[0.01em]">
                        {inv.customerName}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-text whitespace-nowrap">
                        {inv.phone}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-right font-bold text-text whitespace-nowrap">
                        {formatMoney(inv.amountToPay, lang)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            onClick={() => setViewInvoice(inv)}
                            className="px-3 min-h-[38px]"
                          >
                            <Eye className="w-4 h-4" strokeWidth={1.5} />
                            <span>{t('app.open')}</span>
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => openEditInvoiceModal(inv)}
                            className="px-3 min-h-[38px]"
                          >
                            <Pencil className="w-4 h-4" strokeWidth={1.5} />
                            <span>{t('app.edit')}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={() => triggerPrintNode(inv)}
                            aria-label={`${t('app.print')} ${inv.invoiceNo || inv.parcelId || inv.customerName}`}
                            className="px-3 min-h-[38px]"
                          >
                            <Printer className="w-4 h-4" strokeWidth={1.5} />
                            <span>{t('app.print')}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={() => void handleRowDownload(inv)}
                            disabled={exporting}
                            aria-label={`${t('app.download')} ${inv.invoiceNo || inv.parcelId || inv.customerName}`}
                            className="px-3 min-h-[38px]"
                          >
                            <Download className="w-4 h-4" strokeWidth={1.5} />
                            <span>{t('app.download')}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={() => setHistoryInvoiceId(inv.id)}
                            aria-label={`${t('app.viewHistory')} ${inv.invoiceNo || inv.parcelId || inv.customerName}`}
                            className="px-3 min-h-[38px]"
                          >
                            <History className="w-4 h-4" strokeWidth={1.5} />
                            <span>{t('app.viewHistory')}</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {desktopWin.bottomPadding > 0 && (
                    <tr aria-hidden="true">
                      <td colSpan={6} style={{ height: desktopWin.bottomPadding }} />
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile stacked cards */}
          <div
            ref={mobileListRef}
            className="md:hidden space-y-3"
            style={
              mobileWin.isVirtualized
                ? { paddingTop: mobileWin.topPadding, paddingBottom: mobileWin.bottomPadding }
                : undefined
            }
          >
            {mobileRows.map((inv) => (
              <div
                key={inv.id}
                className="rounded-[16px] bg-card border border-line p-4 shadow-card space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold tabular-nums text-text break-all">
                      {inv.invoiceNo || '—'}
                    </div>
                    {inv.parcelId && (
                      <div className="text-text-muted break-all">
                        {t('receipt.parcelId')}: {inv.parcelId}
                      </div>
                    )}
                    <div className="text-text-muted tabular-nums">
                      {formatDateTime(inv.createdAt, lang)}
                    </div>
                  </div>
                  <div className="font-bold tabular-nums text-text shrink-0">
                    {formatMoney(inv.amountToPay, lang)}
                  </div>
                </div>

                <div>
                  <div className="font-bold text-text">{inv.customerName}</div>
                  <div className="text-text-muted tabular-nums">{inv.phone}</div>
                  {inv.revision > 1 && (
                    <span className="inline-block mt-1 rounded-[6px] bg-french-beige text-black px-2 py-0.5 font-bold">
                      {t('app.edited')}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
                  <Button variant="secondary" onClick={() => setViewInvoice(inv)} className="flex-1">
                    {t('app.open')}
                  </Button>
                  <Button variant="secondary" onClick={() => openEditInvoiceModal(inv)} className="flex-1">
                    {t('app.edit')}
                  </Button>
                  <Button variant="ghost" onClick={() => triggerPrintNode(inv)} className="flex-1">
                    {t('app.print')}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => void handleRowDownload(inv)}
                    disabled={exporting}
                    className="flex-1"
                  >
                    {t('app.download')}
                  </Button>
                  <Button variant="ghost" onClick={() => setHistoryInvoiceId(inv.id)} className="flex-1">
                    {t('app.viewHistory')}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
              >
                {t('app.loadMore')}
              </Button>
            </div>
          )}
        </>
      )}

      {/* New / Edit Invoice Modal with Live Receipt Preview */}
      <Modal
        open={formOpen}
        onClose={requestCloseForm}
        title={activeInvoice ? t('invoices.editInvoiceTitle') : t('invoices.newInvoiceBtn')}
        subtitle={activeInvoice ? t('sales.editNote') : undefined}
        maxWidthClass="md:max-w-4xl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveOnly} noValidate className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                id="inv-invoice-no"
                label={t('invoices.invoiceNo')}
                hint={t('invoices.invoiceNoHint')}
                error={errors.invoiceNo ? t(errors.invoiceNo) : undefined}
              >
                <Input
                  id="inv-invoice-no"
                  type="text"
                  maxLength={64}
                  value={form.invoiceNo}
                  onChange={(e) => setForm((f) => ({ ...f, invoiceNo: e.target.value }))}
                  onBlur={() => validateField('invoiceNo')}
                  hasError={Boolean(errors.invoiceNo)}
                />
              </Field>

              <Field
                id="inv-parcel-id"
                label={t('invoices.parcelId')}
                hint={t('invoices.parcelIdHint')}
                error={errors.parcelId ? t(errors.parcelId) : undefined}
              >
                <Input
                  id="inv-parcel-id"
                  type="text"
                  maxLength={64}
                  value={form.parcelId}
                  onChange={(e) => setForm((f) => ({ ...f, parcelId: e.target.value }))}
                  onBlur={() => validateField('parcelId')}
                  hasError={Boolean(errors.parcelId)}
                />
              </Field>
            </div>

            <Field
              id="inv-customer"
              label={t('invoices.customerName')}
              error={errors.customerName ? t(errors.customerName) : undefined}
              required
            >
              <Input
                id="inv-customer"
                type="text"
                autoFocus
                value={form.customerName}
                onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                onBlur={() => validateField('customerName')}
                hasError={Boolean(errors.customerName)}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field
                id="inv-city"
                label={t('invoices.city')}
                error={errors.city ? t(errors.city) : undefined}
                required
              >
                <Input
                  id="inv-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  onBlur={() => validateField('city')}
                  hasError={Boolean(errors.city)}
                />
              </Field>

              <Field
                id="inv-district"
                label={t('invoices.district')}
                error={errors.district ? t(errors.district) : undefined}
                required
              >
                <Input
                  id="inv-district"
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                  onBlur={() => validateField('district')}
                  hasError={Boolean(errors.district)}
                />
              </Field>

              <Field
                id="inv-thana"
                label={t('invoices.thana')}
                error={errors.thana ? t(errors.thana) : undefined}
                required
              >
                <Input
                  id="inv-thana"
                  type="text"
                  value={form.thana}
                  onChange={(e) => setForm((f) => ({ ...f, thana: e.target.value }))}
                  onBlur={() => validateField('thana')}
                  hasError={Boolean(errors.thana)}
                />
              </Field>
            </div>

            <Field
              id="inv-full-address"
              label={t('invoices.fullAddress')}
              error={errors.fullAddress ? t(errors.fullAddress) : undefined}
              required
            >
              <Input
                id="inv-full-address"
                type="text"
                value={form.fullAddress}
                onChange={(e) => setForm((f) => ({ ...f, fullAddress: e.target.value }))}
                onBlur={() => validateField('fullAddress')}
                hasError={Boolean(errors.fullAddress)}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                id="inv-phone"
                label={t('invoices.phone')}
                hint={t('sales.phoneHint')}
                error={errors.phone ? t(errors.phone) : undefined}
                required
              >
                <Input
                  id="inv-phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  onBlur={() => validateField('phone')}
                  hasError={Boolean(errors.phone)}
                />
              </Field>

              <Field
                id="inv-amount"
                label={t('invoices.amountToPay')}
                error={errors.amountToPay ? t(errors.amountToPay) : undefined}
                required
              >
                <Input
                  id="inv-amount"
                  type="text"
                  inputMode="decimal"
                  value={form.amountToPay}
                  onChange={(e) => setForm((f) => ({ ...f, amountToPay: e.target.value }))}
                  onBlur={() => validateField('amountToPay')}
                  hasError={Boolean(errors.amountToPay)}
                />
              </Field>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" variant="primary" loading={saving}>
                {saving ? t('app.saving') : t('app.save')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => void handleFormPrint()}
                disabled={saving || exporting}
              >
                <Printer className="w-4 h-4" strokeWidth={1.5} />
                <span>{t('app.print')}</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => void handleFormDownload()}
                loading={exporting}
                disabled={saving}
              >
                <Download className="w-4 h-4" strokeWidth={1.5} />
                <span>{t('app.download')}</span>
              </Button>
            </div>
          </form>

          <div className="lg:col-span-5 space-y-2">
            <div className="font-bold text-text-muted">{t('invoices.previewTitle')}</div>
            <Receipt data={liveReceiptData} exportRef={formReceiptExportRef} />
          </div>
        </div>
      </Modal>

      {/* Open saved invoice modal */}
      <Modal
        open={Boolean(viewInvoice)}
        onClose={() => setViewInvoice(null)}
        title={
          viewInvoice
            ? viewInvoice.invoiceNo || viewInvoice.parcelId || t('receipt.invoice')
            : t('receipt.invoice')
        }
      >
        {viewInvoice && (
          <div className="space-y-4">
            <Receipt
              exportRef={viewReceiptExportRef}
              data={{
                businessName,
                invoiceNo: viewInvoice.invoiceNo,
                parcelId: viewInvoice.parcelId,
                date: viewInvoice.createdAt,
                customerName: viewInvoice.customerName,
                phone: viewInvoice.phone,
                fullAddress: viewInvoice.fullAddress,
                thana: viewInvoice.thana,
                district: viewInvoice.district,
                city: viewInvoice.city,
                amountToPay: viewInvoice.amountToPay,
              }}
            />
            <div className="flex flex-wrap justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  const target = viewInvoice;
                  setViewInvoice(null);
                  openEditInvoiceModal(target);
                }}
              >
                <Pencil className="w-4 h-4" strokeWidth={1.5} />
                <span>{t('app.edit')}</span>
              </Button>
              <Button variant="secondary" onClick={() => triggerPrintNode(viewInvoice)}>
                <Printer className="w-4 h-4" strokeWidth={1.5} />
                <span>{t('app.print')}</span>
              </Button>
              <Button
                variant="primary"
                loading={exporting}
                onClick={() =>
                  void runDownloadOnNode(
                    viewReceiptExportRef.current,
                    viewInvoice.invoiceNo || viewInvoice.parcelId || viewInvoice.customerName,
                  )
                }
              >
                <Download className="w-4 h-4" strokeWidth={1.5} />
                <span>{t('app.download')}</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* iOS / blocked download fallback modal */}
      <Modal
        open={Boolean(fallbackImageUrl)}
        onClose={() => setFallbackImageUrl(null)}
        title={t('receipt.invoice')}
        subtitle={t('invoices.downloadSafariHint')}
      >
        {fallbackImageUrl && (
          <div className="flex flex-col items-center gap-4">
            <img
              src={fallbackImageUrl}
              alt={t('receipt.invoice')}
              className="w-full max-w-sm rounded-[12px] border border-line"
            />
          </div>
        )}
      </Modal>

      {/* Unsaved confirmation */}
      <Modal
        open={unsavedConfirmOpen}
        onClose={() => setUnsavedConfirmOpen(false)}
        title={t('app.unsavedWarning')}
        maxWidthClass="md:max-w-md"
      >
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => setUnsavedConfirmOpen(false)}>
            {t('app.stayHere')}
          </Button>
          <Button variant="primary" onClick={confirmDiscardForm}>
            {t('app.leavePage')}
          </Button>
        </div>
      </Modal>

      {/* History modal */}
      <HistoryPanel
        open={Boolean(historyInvoiceId)}
        onClose={() => setHistoryInvoiceId(null)}
        collectionPath={invoicesCollectionPath}
        docId={historyInvoiceId}
        ownerId={user?.uid ?? null}
      />

      {/* Dedicated print & off-screen row PNG export container */}
      {printSource && (
        <div
          aria-hidden="true"
          className="fixed -left-[9999px] top-0 pointer-events-none"
        >
          <Receipt
            exportRef={rowExportRef}
            printId="hisab-print-area"
            data={{
              businessName,
              invoiceNo: printSource.invoiceNo,
              parcelId: printSource.parcelId,
              date: printSource.createdAt,
              customerName: printSource.customerName,
              phone: printSource.phone,
              fullAddress: printSource.fullAddress,
              thana: printSource.thana,
              district: printSource.district,
              city: printSource.city,
              amountToPay: printSource.amountToPay,
            }}
          />
        </div>
      )}
    </div>
  );
};
