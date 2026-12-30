import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Globe, History, Instagram, MessageCircle, Music2, Pencil, Plus, Share2 } from 'lucide-react';
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { useGuestGate } from '../../auth/GuestGate';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { HistoryPanel } from '../../components/ui/HistoryPanel';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Reveal } from '../../components/ui/Reveal';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { useToast } from '../../components/ui/Toast';
import {
  COLLECTION_BUSINESSES,
  PAGE_SIZE,
  PLATFORMS,
  SUBCOLLECTION_SALES,
} from '../../constants';
import { useData } from '../../data/DataProvider';
import type { TranslationKey } from '../../i18n/en';
import {
  formatCount,
  formatDateTime,
  formatMoney,
  getDhakaDateParts,
  toAsciiDigits,
} from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';
import { calculatePlatformStats } from '../../lib/calc';
import { useRegisterUnsaved } from '../../lib/unsavedRegistry';
import { useWindowedSlice } from '../../lib/useWindowedSlice';
import { extractFieldErrors, saleSchema } from '../../lib/validators';
import type { Platform, SaleRecord } from '../../types';

type DateFilter = 'all' | 'today' | '7d' | '30d';

interface SaleFormState {
  customerName: string;
  phone: string;
  address: string;
  productName: string;
  sellingPrice: string;
  profit: string;
}

const EMPTY_FORM: SaleFormState = {
  customerName: '',
  phone: '',
  address: '',
  productName: '',
  sellingPrice: '',
  profit: '',
};

function getDraftKey(platform: Platform) {
  return `hisab_buddy_sale_draft_${platform}`;
}

function readDraft(platform: Platform): SaleFormState {
  try {
    const raw = window.sessionStorage.getItem(getDraftKey(platform));
    if (!raw) return EMPTY_FORM;
    const parsed = JSON.parse(raw) as Partial<SaleFormState>;
    return {
      customerName: parsed.customerName ?? '',
      phone: parsed.phone ?? '',
      address: parsed.address ?? '',
      productName: parsed.productName ?? '',
      sellingPrice: parsed.sellingPrice ?? '',
      profit: parsed.profit ?? '',
    };
  } catch {
    return EMPTY_FORM;
  }
}

function PlatformIcon({ platform }: { platform: Platform }) {
  const cls = 'w-5 h-5 text-black shrink-0';
  switch (platform) {
    case 'tiktok':
      return <Music2 className={cls} strokeWidth={1.5} />;
    case 'facebook':
      return <Share2 className={cls} strokeWidth={1.5} />;
    case 'website':
      return <Globe className={cls} strokeWidth={1.5} />;
    case 'instagram':
      return <Instagram className={cls} strokeWidth={1.5} />;
    case 'whatsapp':
      return <MessageCircle className={cls} strokeWidth={1.5} />;
  }
}

export const SalesPage: React.FC = () => {
  const { platform: rawPlatform } = useParams<{ platform?: string }>();
  const navigate = useNavigate();
  const { lang, t } = useT();
  const { user } = useAuth();
  const { ensureSignedIn } = useGuestGate();
  const { sales, loading, addSale, updateSale } = useData();
  const { showToast } = useToast();
  const shouldReduceMotion = useReducedMotion();

  const selectedPlatform: Platform | null =
    rawPlatform && (PLATFORMS as readonly string[]).includes(rawPlatform)
      ? (rawPlatform as Platform)
      : null;

  useEffect(() => {
    if (rawPlatform && !selectedPlatform) {
      navigate('/sales', { replace: true });
    }
  }, [rawPlatform, selectedPlatform, navigate]);

  const platformStats = useMemo(() => calculatePlatformStats(sales), [sales]);

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const deferredSearch = useDeferredValue(search);
  const deferredDateFilter = useDeferredValue(dateFilter);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const desktopTableRef = useRef<HTMLDivElement>(null);
  const mobileListRef = useRef<HTMLDivElement>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);
  const [form, setForm] = useState<SaleFormState>(EMPTY_FORM);
  const [initialFormSnapshot, setInitialFormSnapshot] = useState<SaleFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, TranslationKey>>({});
  const [saving, setSaving] = useState(false);
  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);

  const [historySaleId, setHistorySaleId] = useState<string | null>(null);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
    setSearch('');
    setDateFilter('all');
  }, [selectedPlatform]);

  // Keep draft in sessionStorage for new sales
  useEffect(() => {
    if (!modalOpen || editingSale || !selectedPlatform) return;
    try {
      window.sessionStorage.setItem(getDraftKey(selectedPlatform), JSON.stringify(form));
    } catch {
      // Ignore storage errors
    }
  }, [form, modalOpen, editingSale, selectedPlatform]);

  const isDirty = useMemo(() => {
    return (
      form.customerName !== initialFormSnapshot.customerName ||
      form.phone !== initialFormSnapshot.phone ||
      form.address !== initialFormSnapshot.address ||
      form.productName !== initialFormSnapshot.productName ||
      form.sellingPrice !== initialFormSnapshot.sellingPrice ||
      form.profit !== initialFormSnapshot.profit
    );
  }, [form, initialFormSnapshot]);

  useRegisterUnsaved('sale-modal', modalOpen && isDirty);

  useEffect(() => {
    if (!modalOpen || !isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [modalOpen, isDirty]);

  const openNewSaleModal = () => {
    if (!selectedPlatform) return;
    const draft = readDraft(selectedPlatform);
    setEditingSale(null);
    setForm(draft);
    setInitialFormSnapshot(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEditSaleModal = (sale: SaleRecord) => {
    const prefill: SaleFormState = {
      customerName: sale.customerName,
      phone: sale.phone,
      address: sale.address,
      productName: sale.productName,
      sellingPrice: String(sale.sellingPrice),
      profit: String(sale.profit),
    };
    setEditingSale(sale);
    setForm(prefill);
    setInitialFormSnapshot(prefill);
    setErrors({});
    setModalOpen(true);
  };

  const requestCloseModal = () => {
    if (saving) return;
    if (isDirty) {
      setUnsavedConfirmOpen(true);
    } else {
      setModalOpen(false);
    }
  };

  const confirmDiscardModal = () => {
    setUnsavedConfirmOpen(false);
    setModalOpen(false);
    if (!editingSale && selectedPlatform) {
      try {
        window.sessionStorage.removeItem(getDraftKey(selectedPlatform));
      } catch {
        // Ignore
      }
    }
  };

  const validateSingleField = (field: keyof SaleFormState) => {
    if (!selectedPlatform) return;
    const parsed = saleSchema.safeParse({
      platform: selectedPlatform,
      ...form,
    });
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlatform || saving) return;

    const parsed = saleSchema.safeParse({
      platform: selectedPlatform,
      ...form,
    });
    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      return;
    }

    if (!ensureSignedIn()) {
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      if (editingSale) {
        const changed = await updateSale(editingSale, parsed.data);
        if (!changed) {
          showToast('validation.noChanges', 'error');
        } else {
          showToast('sales.updatedToast', 'success');
        }
        setModalOpen(false);
      } else {
        await addSale(parsed.data);
        try {
          window.sessionStorage.removeItem(getDraftKey(selectedPlatform));
        } catch {
          // Ignore
        }
        setForm(EMPTY_FORM);
        setInitialFormSnapshot(EMPTY_FORM);
        showToast('sales.savedToast', 'success');
        setModalOpen(false);
      }
    } catch {
      showToast('auth.err.unknown', 'error');
    } finally {
      setSaving(false);
    }
  };

  const platformSales = useMemo(() => {
    if (!selectedPlatform) return [];
    const needle = toAsciiDigits(deferredSearch).trim().toLowerCase();
    const now = new Date();
    const todayParts = getDhakaDateParts(now);

    return sales.filter((s) => {
      if (s.platform !== selectedPlatform) return false;

      if (deferredDateFilter !== 'all') {
        const diffMs = now.getTime() - s.createdAt.getTime();
        if (deferredDateFilter === 'today') {
          const p = getDhakaDateParts(s.createdAt);
          if (
            p.year !== todayParts.year ||
            p.month !== todayParts.month ||
            p.day !== todayParts.day
          ) {
            return false;
          }
        } else if (deferredDateFilter === '7d' && diffMs > 7 * 86_400_000) {
          return false;
        } else if (deferredDateFilter === '30d' && diffMs > 30 * 86_400_000) {
          return false;
        }
      }

      if (needle) {
        const hay = `${s.customerName} ${s.phone} ${s.productName}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }

      return true;
    });
  }, [sales, selectedPlatform, deferredSearch, deferredDateFilter]);

  const visibleSales = platformSales.slice(0, visibleLimit);
  const hasMore = platformSales.length > visibleLimit;
  const desktopWin = useWindowedSlice(desktopTableRef, visibleSales.length, 64, 100);
  const mobileWin = useWindowedSlice(mobileListRef, visibleSales.length, 210, 100);
  const desktopRows = visibleSales.slice(desktopWin.start, desktopWin.end);
  const mobileRows = visibleSales.slice(mobileWin.start, mobileWin.end);

  // Platform Hub (/sales)
  if (!selectedPlatform) {
    return (
      <div className="space-y-6">
        <Reveal>
          <div className="space-y-1.5">
            <h1 className="font-bold text-text">{t('sales.title')}</h1>
            <p className="text-text-muted">{t('sales.help')}</p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {platformStats.map((stat, idx) => {
            const pLabel = t(`platform.${stat.platform}` as TranslationKey);
            return (
              <Reveal key={stat.platform} delay={idx * 0.04}>
                <button
                  type="button"
                  onClick={() => navigate(`/sales/${stat.platform}`)}
                  className="group w-full text-left rounded-[16px] bg-card border border-line p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-black cursor-pointer space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-[12px] bg-soft inline-flex items-center justify-center">
                        <PlatformIcon platform={stat.platform} />
                      </span>
                      <span className="font-bold text-text transition-all duration-200 group-hover:tracking-[0.02em]">
                        {pLabel}
                      </span>
                    </div>
                    <span className="text-text-muted tabular-nums">
                      {t('sales.platformSalesLabel', {
                        count: formatCount(stat.salesCount, lang),
                      })}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-line grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-text-muted">{t('sales.platformRevenueLabel')}</div>
                      <div className="font-bold text-text tabular-nums mt-0.5">
                        {formatMoney(stat.revenue, lang)}
                      </div>
                    </div>
                    <div>
                      <div className="text-text-muted">{t('sales.platformProfitLabel')}</div>
                      <div className="font-bold text-text tabular-nums mt-0.5">
                        {formatMoney(stat.profit, lang)}
                      </div>
                    </div>
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
    );
  }

  const platformName = t(`platform.${selectedPlatform}` as TranslationKey);
  const salesCollectionPath = user
    ? `${COLLECTION_BUSINESSES}/${user.uid}/${SUBCOLLECTION_SALES}`
    : '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => navigate('/sales')}
            className="inline-flex items-center gap-2 text-text-muted hover:text-text transition-colors cursor-pointer min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>{t('sales.backToPlatforms')}</span>
          </button>
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-[12px] bg-card border border-line inline-flex items-center justify-center">
              <PlatformIcon platform={selectedPlatform} />
            </span>
            <h1 className="font-bold text-text">{platformName}</h1>
          </div>
        </div>

        <Button variant="primary" onClick={openNewSaleModal}>
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          <span>{t('sales.newSaleBtn')}</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="w-full lg:max-w-sm">
          <Input
            type="search"
            aria-label={t('app.search')}
            placeholder={t('sales.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="overflow-x-auto pb-1">
          <SegmentedControl
            ariaLabel={t('app.date')}
            layoutId="hisab-sales-date-filter"
            value={dateFilter}
            onChange={setDateFilter}
            options={[
              { value: 'all', label: t('app.all') },
              { value: 'today', label: t('app.today') },
              { value: '7d', label: t('app.last7Days') },
              { value: '30d', label: t('app.last30Days') },
            ]}
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-[16px] bg-soft animate-pulse" />
          ))}
        </div>
      ) : visibleSales.length === 0 ? (
        search || dateFilter !== 'all' ? (
          <EmptyState title={t('sales.noMatches')} body={t('sales.emptyBody', { platform: platformName })} />
        ) : (
          <EmptyState
            title={t('sales.emptyTitle', { platform: platformName })}
            body={t('sales.emptyBody', { platform: platformName })}
            actionLabel={t('sales.newSaleBtn')}
            onAction={openNewSaleModal}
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
                    <th className="py-3.5 px-4 font-bold">{t('app.date')}</th>
                    <th className="py-3.5 px-4 font-bold">{t('sales.customerName')}</th>
                    <th className="py-3.5 px-4 font-bold">{t('sales.phone')}</th>
                    <th className="py-3.5 px-4 font-bold">{t('sales.productName')}</th>
                    <th className="py-3.5 px-4 font-bold text-right">{t('sales.sellingPrice')}</th>
                    <th className="py-3.5 px-4 font-bold text-right">{t('sales.profit')}</th>
                    <th className="py-3.5 px-4 font-bold text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {desktopWin.topPadding > 0 && (
                    <tr aria-hidden="true">
                      <td colSpan={7} style={{ height: desktopWin.topPadding }} />
                    </tr>
                  )}
                  <AnimatePresence initial={false}>
                    {desktopRows.map((sale) => (
                      <m.tr
                        key={sale.id}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className="group odd:bg-card even:bg-page hover:bg-soft transition-colors"
                      >
                        <td className="py-3.5 px-4 tabular-nums text-text-muted whitespace-nowrap">
                          <div>{formatDateTime(sale.createdAt, lang)}</div>
                          {sale.revision > 1 && (
                            <span className="inline-block mt-1 rounded-[6px] bg-french-beige text-black px-2 py-0.5 font-bold">
                              {t('app.edited')}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-text transition-all duration-150 group-hover:tracking-[0.01em]">
                          {sale.customerName}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-text whitespace-nowrap">
                          {sale.phone}
                        </td>
                        <td className="py-3.5 px-4 text-text">{sale.productName}</td>
                        <td className="py-3.5 px-4 tabular-nums text-right font-bold text-text whitespace-nowrap">
                          {formatMoney(sale.sellingPrice, lang)}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-right font-bold text-text whitespace-nowrap">
                          {formatMoney(sale.profit, lang)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="secondary"
                              onClick={() => openEditSaleModal(sale)}
                              aria-label={`${t('app.edit')} ${sale.customerName}`}
                              className="px-3 min-h-[38px]"
                            >
                              <Pencil className="w-4 h-4" strokeWidth={1.5} />
                              <span>{t('app.edit')}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setHistorySaleId(sale.id)}
                              aria-label={`${t('app.viewHistory')} ${sale.customerName}`}
                              className="px-3 min-h-[38px]"
                            >
                              <History className="w-4 h-4" strokeWidth={1.5} />
                              <span>{t('app.viewHistory')}</span>
                            </Button>
                          </div>
                        </td>
                      </m.tr>
                    ))}
                  </AnimatePresence>
                  {desktopWin.bottomPadding > 0 && (
                    <tr aria-hidden="true">
                      <td colSpan={7} style={{ height: desktopWin.bottomPadding }} />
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
            {mobileRows.map((sale) => (
              <div
                key={sale.id}
                className="rounded-[16px] bg-card border border-line p-4 shadow-card space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-text break-words">
                      {sale.customerName}
                    </div>
                    <div className="text-text-muted tabular-nums">{sale.phone}</div>
                  </div>
                  <div className="text-right text-text-muted tabular-nums shrink-0">
                    <div>{formatDateTime(sale.createdAt, lang)}</div>
                    {sale.revision > 1 && (
                      <span className="inline-block mt-1 rounded-[6px] bg-french-beige text-black px-2 py-0.5 font-bold">
                        {t('app.edited')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-text break-words">{sale.productName}</div>

                <div className="pt-2 border-t border-line grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-text-muted">{t('sales.sellingPrice')}</div>
                    <div className="font-bold text-text tabular-nums">
                      {formatMoney(sale.sellingPrice, lang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-text-muted">{t('sales.profit')}</div>
                    <div className="font-bold text-text tabular-nums">
                      {formatMoney(sale.profit, lang)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    variant="secondary"
                    onClick={() => openEditSaleModal(sale)}
                    className="flex-1"
                  >
                    <Pencil className="w-4 h-4" strokeWidth={1.5} />
                    <span>{t('app.edit')}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setHistorySaleId(sale.id)}
                    className="flex-1"
                  >
                    <History className="w-4 h-4" strokeWidth={1.5} />
                    <span>{t('app.viewHistory')}</span>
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

      {/* New / Edit Sale Modal */}
      <Modal
        open={modalOpen}
        onClose={requestCloseModal}
        title={editingSale ? t('sales.editSaleTitle') : t('sales.newSaleBtn')}
        subtitle={editingSale ? t('sales.editNote') : undefined}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex items-center gap-2 text-text">
            <PlatformIcon platform={selectedPlatform} />
            <span>
              {t('sales.platformLabel')}: <strong className="font-bold">{platformName}</strong>
            </span>
          </div>

          <Field
            id="sale-customer"
            label={t('sales.customerName')}
            error={errors.customerName ? t(errors.customerName) : undefined}
            required
          >
            <Input
              id="sale-customer"
              type="text"
              autoFocus
              value={form.customerName}
              onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
              onBlur={() => validateSingleField('customerName')}
              hasError={Boolean(errors.customerName)}
            />
          </Field>

          <Field
            id="sale-phone"
            label={t('sales.phone')}
            hint={t('sales.phoneHint')}
            error={errors.phone ? t(errors.phone) : undefined}
            required
          >
            <Input
              id="sale-phone"
              type="tel"
              inputMode="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              onBlur={() => validateSingleField('phone')}
              hasError={Boolean(errors.phone)}
            />
          </Field>

          <Field
            id="sale-address"
            label={t('sales.address')}
            error={errors.address ? t(errors.address) : undefined}
            required
          >
            <Input
              id="sale-address"
              type="text"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              onBlur={() => validateSingleField('address')}
              hasError={Boolean(errors.address)}
            />
          </Field>

          <Field
            id="sale-product"
            label={t('sales.productName')}
            error={errors.productName ? t(errors.productName) : undefined}
            required
          >
            <Input
              id="sale-product"
              type="text"
              value={form.productName}
              onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))}
              onBlur={() => validateSingleField('productName')}
              hasError={Boolean(errors.productName)}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="sale-price"
              label={t('sales.sellingPrice')}
              error={errors.sellingPrice ? t(errors.sellingPrice) : undefined}
              required
            >
              <Input
                id="sale-price"
                type="text"
                inputMode="decimal"
                value={form.sellingPrice}
                onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                onBlur={() => validateSingleField('sellingPrice')}
                hasError={Boolean(errors.sellingPrice)}
              />
            </Field>

            <Field
              id="sale-profit"
              label={t('sales.profit')}
              hint={t('sales.profitHint')}
              error={errors.profit ? t(errors.profit) : undefined}
              required
            >
              <Input
                id="sale-profit"
                type="text"
                inputMode="text"
                value={form.profit}
                onChange={(e) => setForm((f) => ({ ...f, profit: e.target.value }))}
                onBlur={() => validateSingleField('profit')}
                hasError={Boolean(errors.profit)}
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={requestCloseModal} disabled={saving}>
              {t('app.cancel')}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {saving ? t('app.saving') : t('app.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Unsaved changes confirmation */}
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
          <Button variant="primary" onClick={confirmDiscardModal}>
            {t('app.leavePage')}
          </Button>
        </div>
      </Modal>

      {/* Immutable History modal */}
      <HistoryPanel
        open={Boolean(historySaleId)}
        onClose={() => setHistorySaleId(null)}
        collectionPath={salesCollectionPath}
        docId={historySaleId}
        ownerId={user?.uid ?? null}
      />
    </div>
  );
};
