import { Check, History, Link2, Pencil, Plus, X } from 'lucide-react';
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { useGuestGate } from '../../auth/GuestGate';
import { Button } from '../../components/ui/Button';
import { Counter } from '../../components/ui/Counter';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { HistoryPanel } from '../../components/ui/HistoryPanel';
import { Input, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Reveal } from '../../components/ui/Reveal';
import { useToast } from '../../components/ui/Toast';
import {
  COLLECTION_BUSINESSES,
  PAGE_SIZE,
  SUBCOLLECTION_RETURNS,
} from '../../constants';
import { useData } from '../../data/DataProvider';
import type { TranslationKey } from '../../i18n/en';
import {
  formatCount,
  formatDateTime,
  formatMoney,
  toAsciiDigits,
} from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';
import {
  calculateTotals,
  effectiveReturns,
  previewReturnMatch,
} from '../../lib/calc';
import { useRegisterUnsaved } from '../../lib/unsavedRegistry';
import { useWindowedSlice } from '../../lib/useWindowedSlice';
import {
  extractFieldErrors,
  parseLocalizedMoney,
  returnSchema,
} from '../../lib/validators';
import type { ReturnRecord, SaleRecord } from '../../types';

interface ReturnFormState {
  productName: string;
  customerName: string;
  phone: string;
  productAmount: string;
  profitLost: string;
  reason: string;
  linkedSaleId: string;
}

const EMPTY_FORM: ReturnFormState = {
  productName: '',
  customerName: '',
  phone: '',
  productAmount: '',
  profitLost: '',
  reason: '',
  linkedSaleId: '',
};

const DRAFT_KEY = 'hisab_buddy_return_draft';

function readDraft(): ReturnFormState {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_FORM;
    const parsed = JSON.parse(raw) as Partial<ReturnFormState>;
    return {
      productName: parsed.productName ?? '',
      customerName: parsed.customerName ?? '',
      phone: parsed.phone ?? '',
      productAmount: parsed.productAmount ?? '',
      profitLost: parsed.profitLost ?? '',
      reason: parsed.reason ?? '',
      linkedSaleId: parsed.linkedSaleId ?? '',
    };
  } catch {
    return EMPTY_FORM;
  }
}

export const ReturnsPage: React.FC = () => {
  const { lang, t } = useT();
  const { user } = useAuth();
  const { ensureSignedIn } = useGuestGate();
  const { sales, returns, loading, addReturn, updateReturn } = useData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const listRef = useRef<HTMLDivElement>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReturn, setEditingReturn] = useState<ReturnRecord | null>(null);
  const [form, setForm] = useState<ReturnFormState>(EMPTY_FORM);
  const [initialSnapshot, setInitialSnapshot] = useState<ReturnFormState>(EMPTY_FORM);
  const [saleLookup, setSaleLookup] = useState('');
  const [focusPickerOnOpen, setFocusPickerOnOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, TranslationKey>>({});
  const [saving, setSaving] = useState(false);
  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);

  const [historyReturnId, setHistoryReturnId] = useState<string | null>(null);

  const saleLookupRef = useRef<HTMLInputElement | null>(null);
  const productInputRef = useRef<HTMLInputElement | null>(null);

  const totals = useMemo(() => calculateTotals(sales, returns), [sales, returns]);
  const effectiveList = useMemo(
    () => effectiveReturns(sales, returns),
    [sales, returns],
  );
  const effectiveById = useMemo(
    () => new Map(effectiveList.map((e) => [e.returnId, e])),
    [effectiveList],
  );
  const saleById = useMemo(
    () => new Map(sales.map((s) => [s.id, s])),
    [sales],
  );

  useEffect(() => {
    if (!modalOpen) return;
    const id = window.setTimeout(() => {
      if (focusPickerOnOpen && saleLookupRef.current) {
        saleLookupRef.current.focus();
      } else if (productInputRef.current) {
        productInputRef.current.focus();
      }
    }, 30);
    return () => window.clearTimeout(id);
  }, [modalOpen, focusPickerOnOpen]);

  useEffect(() => {
    if (!modalOpen || editingReturn) return;
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {
      // Ignore
    }
  }, [form, modalOpen, editingReturn]);

  const isDirty = useMemo(() => {
    return (
      form.productName !== initialSnapshot.productName ||
      form.customerName !== initialSnapshot.customerName ||
      form.phone !== initialSnapshot.phone ||
      form.productAmount !== initialSnapshot.productAmount ||
      form.profitLost !== initialSnapshot.profitLost ||
      form.reason !== initialSnapshot.reason ||
      form.linkedSaleId !== initialSnapshot.linkedSaleId
    );
  }, [form, initialSnapshot]);

  useRegisterUnsaved('return-modal', modalOpen && isDirty);

  useEffect(() => {
    if (!modalOpen || !isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [modalOpen, isDirty]);

  const openNewReturnModal = () => {
    const draft = readDraft();
    setEditingReturn(null);
    setForm(draft);
    setInitialSnapshot(EMPTY_FORM);
    setSaleLookup('');
    setFocusPickerOnOpen(false);
    setErrors({});
    setModalOpen(true);
  };

  const openEditReturnModal = (ret: ReturnRecord, focusSalePicker = false) => {
    const prefill: ReturnFormState = {
      productName: ret.productName,
      customerName: ret.customerName,
      phone: ret.phone,
      productAmount: String(ret.productAmount),
      profitLost: String(ret.profitLost),
      reason: ret.reason,
      linkedSaleId: ret.linkedSaleId ?? '',
    };
    setEditingReturn(ret);
    setForm(prefill);
    setInitialSnapshot(prefill);
    setSaleLookup('');
    setFocusPickerOnOpen(focusSalePicker);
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
    if (!editingReturn) {
      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }
    }
  };

  const matchingSales = useMemo(() => {
    const q = toAsciiDigits(saleLookup).trim().toLowerCase();
    if (!q) return [];
    return sales
      .filter((s) =>
        `${s.productName} ${s.customerName} ${s.phone}`.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [sales, saleLookup]);

  const pickSale = (sale: SaleRecord) => {
    setForm((prev) => ({
      ...prev,
      productName: sale.productName,
      customerName: sale.customerName,
      phone: sale.phone,
      productAmount: String(sale.sellingPrice),
      profitLost: String(sale.profit),
      linkedSaleId: sale.id,
    }));
    setSaleLookup('');
    setErrors({});
  };

  const showLiveMatchHint = useMemo(() => {
    return (
      Boolean(form.linkedSaleId) ||
      (form.productName.trim().length > 0 && form.phone.trim().length > 0)
    );
  }, [form.linkedSaleId, form.productName, form.phone]);

  const liveMatch = useMemo(() => {
    if (!modalOpen || !showLiveMatchHint) return null;
    const parsedAmount = parseLocalizedMoney(form.productAmount) ?? 0;
    const parsedProfit = parseLocalizedMoney(form.profitLost) ?? 0;
    return previewReturnMatch(sales, returns, {
      id: editingReturn?.id,
      productName: form.productName,
      customerName: form.customerName,
      phone: form.phone,
      productAmount: parsedAmount,
      profitLost: parsedProfit,
      linkedSaleId: form.linkedSaleId || undefined,
      createdAt: editingReturn?.createdAt,
    });
  }, [
    modalOpen,
    showLiveMatchHint,
    sales,
    returns,
    editingReturn,
    form.productName,
    form.customerName,
    form.phone,
    form.productAmount,
    form.profitLost,
    form.linkedSaleId,
  ]);

  const validateField = (field: keyof ReturnFormState) => {
    const parsed = returnSchema.safeParse({
      ...form,
      linkedSaleId: form.linkedSaleId || undefined,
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
    if (saving) return;

    const parsed = returnSchema.safeParse({
      ...form,
      linkedSaleId: form.linkedSaleId || undefined,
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
      if (editingReturn) {
        const changed = await updateReturn(editingReturn, parsed.data);
        if (!changed) {
          showToast('validation.noChanges', 'error');
        } else {
          showToast('returns.updatedToast', 'success');
        }
        setModalOpen(false);
      } else {
        const savedMatch = previewReturnMatch(sales, returns, {
          productName: parsed.data.productName,
          customerName: parsed.data.customerName,
          phone: parsed.data.phone,
          productAmount: parsed.data.productAmount,
          profitLost: parsed.data.profitLost,
          linkedSaleId: parsed.data.linkedSaleId,
        });
        await addReturn(parsed.data);
        try {
          window.sessionStorage.removeItem(DRAFT_KEY);
        } catch {
          // Ignore
        }
        setForm(EMPTY_FORM);
        setInitialSnapshot(EMPTY_FORM);
        showToast(
          savedMatch.status === 'deducted'
            ? 'returns.savedDeductedToast'
            : 'returns.savedNotDeductedToast',
          'success',
        );
        setModalOpen(false);
      }
    } catch {
      showToast('auth.err.unknown', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredReturns = useMemo(() => {
    const needle = toAsciiDigits(deferredSearch).trim().toLowerCase();
    if (!needle) return returns;
    return returns.filter((r) =>
      `${r.productName} ${r.customerName} ${r.phone} ${r.reason}`
        .toLowerCase()
        .includes(needle),
    );
  }, [returns, deferredSearch]);

  const visibleReturns = filteredReturns.slice(0, visibleLimit);
  const hasMore = filteredReturns.length > visibleLimit;
  const listWin = useWindowedSlice(listRef, visibleReturns.length, 230, 100);
  const renderedReturns = visibleReturns.slice(listWin.start, listWin.end);
  const returnsCollectionPath = user
    ? `${COLLECTION_BUSINESSES}/${user.uid}/${SUBCOLLECTION_RETURNS}`
    : '';

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h1 className="font-bold text-text">{t('returns.title')}</h1>
            <p className="text-text-muted">{t('returns.help')}</p>
          </div>
          <Button variant="primary" onClick={openNewReturnModal}>
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>{t('returns.newReturnBtn')}</span>
          </Button>
        </div>
      </Reveal>

      {/* Summary strip */}
      <Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-[16px] bg-card border border-line p-5 shadow-card">
            <div className="text-text-muted">{t('returns.summaryCount')}</div>
            <div className="mt-1 font-bold text-text">
              <Counter value={totals.returnsCount} kind="count" />
            </div>
          </div>
          <div className="rounded-[16px] bg-card border border-line p-5 shadow-card">
            <div className="text-text-muted">{t('returns.summaryAmount')}</div>
            <div className="mt-1 font-bold text-text">
              <Counter value={totals.returnedAmount} kind="money" />
            </div>
          </div>
          <div className="rounded-[16px] bg-card border border-line p-5 shadow-card">
            <div className="text-text-muted">{t('returns.summaryNotDeducted')}</div>
            <div className="mt-1 font-bold text-text">
              <Counter value={totals.notDeductedReturnsCount} kind="count" />
            </div>
          </div>
        </div>
      </Reveal>

      <div className="w-full max-w-sm">
        <Input
          type="search"
          aria-label={t('app.search')}
          placeholder={t('returns.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-[16px] bg-soft animate-pulse" />
          ))}
        </div>
      ) : visibleReturns.length === 0 ? (
        search ? (
          <EmptyState title={t('returns.noMatches')} body={t('returns.emptyBody')} />
        ) : (
          <EmptyState
            title={t('returns.emptyTitle')}
            body={t('returns.emptyBody')}
            actionLabel={t('returns.newReturnBtn')}
            onAction={openNewReturnModal}
          />
        )
      ) : (
        <>
          <div
            ref={listRef}
            className="space-y-3"
            style={
              listWin.isVirtualized
                ? { paddingTop: listWin.topPadding, paddingBottom: listWin.bottomPadding }
                : undefined
            }
          >
            {renderedReturns.map((ret) => {
              const eff = effectiveById.get(ret.id);
              const isDeducted = eff?.status === 'deducted';
              const matchedSale = eff?.matchedSaleId
                ? saleById.get(eff.matchedSaleId)
                : undefined;

              return (
                <div
                  key={ret.id}
                  className="group rounded-[16px] bg-card border border-line p-5 shadow-card space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="font-bold text-text transition-all duration-150 group-hover:tracking-[0.01em] break-words">
                        {ret.productName}
                      </div>
                      <div className="text-text-muted break-words">
                        {ret.customerName} · <span className="tabular-nums">{ret.phone}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {isDeducted ? (
                          <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-black px-2.5 py-1 text-text-on-black">
                            <Check className="w-3.5 h-3.5 shrink-0 text-french-beige" strokeWidth={1.75} />
                            <span>{t('returns.badgeDeducted')}</span>
                          </span>
                        ) : (
                          <>
                            <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-soft border border-black px-2.5 py-1 text-black">
                              <span>{t('returns.badgeNotDeducted')}</span>
                            </span>
                            {sales.length > 0 && (
                              <button
                                type="button"
                                onClick={() => openEditReturnModal(ret, true)}
                                className="inline-flex items-center gap-1 text-text underline underline-offset-4 hover:text-text-muted cursor-pointer"
                              >
                                <Link2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                                <span>{t('returns.pickFromSaleLink')}</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right text-text-muted tabular-nums shrink-0">
                      <div>{formatDateTime(ret.createdAt, lang)}</div>
                      {ret.revision > 1 && (
                        <span className="inline-block mt-1 rounded-[6px] bg-french-beige text-black px-2 py-0.5 font-bold">
                          {t('app.edited')}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-text whitespace-pre-wrap break-words bg-page rounded-[12px] p-3.5 border border-line">
                    {ret.reason}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap gap-5 tabular-nums">
                      <div>
                        <span className="text-text-muted">{t('returns.productAmount')}: </span>
                        <span className="font-bold text-text">
                          {formatMoney(ret.productAmount, lang)}
                        </span>
                        {isDeducted &&
                          eff &&
                          matchedSale &&
                          eff.deductedRevenue !== ret.productAmount && (
                            <span className="text-text-muted ml-1.5">
                              ({formatMoney(-eff.deductedRevenue, lang)})
                            </span>
                          )}
                      </div>
                      <div>
                        <span className="text-text-muted">{t('returns.profitLost')}: </span>
                        <span className="font-bold text-text">
                          {formatMoney(ret.profitLost, lang)}
                        </span>
                        {isDeducted &&
                          eff &&
                          matchedSale &&
                          eff.deductedProfit !== ret.profitLost && (
                            <span className="text-text-muted ml-1.5">
                              ({formatMoney(-eff.deductedProfit, lang)})
                            </span>
                          )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => openEditReturnModal(ret, false)}
                        className="px-3 min-h-[38px]"
                      >
                        <Pencil className="w-4 h-4" strokeWidth={1.5} />
                        <span>{t('app.edit')}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setHistoryReturnId(ret.id)}
                        className="px-3 min-h-[38px]"
                      >
                        <History className="w-4 h-4" strokeWidth={1.5} />
                        <span>{t('app.viewHistory')}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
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

      {/* New / Edit Return Modal */}
      <Modal
        open={modalOpen}
        onClose={requestCloseModal}
        title={editingReturn ? t('returns.editReturnTitle') : t('returns.newReturnBtn')}
        subtitle={editingReturn ? t('sales.editNote') : undefined}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Optional saved-sale picker */}
          {sales.length > 0 && (
            <div className="rounded-[12px] bg-page border border-line p-3.5 space-y-2.5">
              <label htmlFor="return-sale-lookup" className="font-bold text-text block">
                {t('returns.pickFromSale')}
              </label>
              <Input
                ref={saleLookupRef}
                id="return-sale-lookup"
                type="search"
                placeholder={t('returns.pickFromSalePlaceholder')}
                value={saleLookup}
                onChange={(e) => setSaleLookup(e.target.value)}
              />
              {form.linkedSaleId && (
                <div className="flex items-center justify-between gap-2 text-text">
                  <span className="inline-flex items-center gap-1.5">
                    <Link2 className="w-4 h-4" strokeWidth={1.5} />
                    <span>{t('returns.linkedToSale')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, linkedSaleId: '' }))}
                    className="inline-flex items-center gap-1 text-text-muted hover:text-text underline cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{t('returns.clearLink')}</span>
                  </button>
                </div>
              )}
              {matchingSales.length > 0 && (
                <div className="divide-y divide-line rounded-[10px] bg-card border border-line overflow-hidden">
                  {matchingSales.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => pickSale(s)}
                      className="w-full text-left px-3 py-2.5 hover:bg-soft transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span className="min-w-0">
                        <span className="font-bold text-text block truncate">
                          {s.productName}
                        </span>
                        <span className="text-text-muted block truncate">
                          {s.customerName} · {s.phone}
                        </span>
                      </span>
                      <span className="font-bold tabular-nums text-text shrink-0">
                        {formatMoney(s.sellingPrice, lang)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <Field
            id="ret-product"
            label={t('returns.productName')}
            error={errors.productName ? t(errors.productName) : undefined}
            required
          >
            <Input
              ref={productInputRef}
              id="ret-product"
              type="text"
              value={form.productName}
              onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))}
              onBlur={() => validateField('productName')}
              hasError={Boolean(errors.productName)}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="ret-customer"
              label={t('returns.customerName')}
              error={errors.customerName ? t(errors.customerName) : undefined}
              required
            >
              <Input
                id="ret-customer"
                type="text"
                value={form.customerName}
                onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                onBlur={() => validateField('customerName')}
                hasError={Boolean(errors.customerName)}
              />
            </Field>

            <Field
              id="ret-phone"
              label={t('returns.phone')}
              hint={t('sales.phoneHint')}
              error={errors.phone ? t(errors.phone) : undefined}
              required
            >
              <Input
                id="ret-phone"
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                onBlur={() => validateField('phone')}
                hasError={Boolean(errors.phone)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="ret-amount"
              label={t('returns.productAmount')}
              hint={t('returns.productAmountHint')}
              error={errors.productAmount ? t(errors.productAmount) : undefined}
              required
            >
              <Input
                id="ret-amount"
                type="text"
                inputMode="decimal"
                value={form.productAmount}
                onChange={(e) => setForm((f) => ({ ...f, productAmount: e.target.value }))}
                onBlur={() => validateField('productAmount')}
                hasError={Boolean(errors.productAmount)}
              />
            </Field>

            <Field
              id="ret-profit-lost"
              label={t('returns.profitLost')}
              hint={t('returns.profitLostHint')}
              error={errors.profitLost ? t(errors.profitLost) : undefined}
              required
            >
              <Input
                id="ret-profit-lost"
                type="text"
                inputMode="text"
                value={form.profitLost}
                onChange={(e) => setForm((f) => ({ ...f, profitLost: e.target.value }))}
                onBlur={() => validateField('profitLost')}
                hasError={Boolean(errors.profitLost)}
              />
            </Field>
          </div>

          <Field
            id="ret-reason"
            label={t('returns.reason')}
            error={errors.reason ? t(errors.reason) : undefined}
            rightSlot={
              <span className="text-text-muted tabular-nums">
                {t('returns.reasonCounter', {
                  count: formatCount(form.reason.length, lang),
                })}
              </span>
            }
            required
          >
            <Textarea
              id="ret-reason"
              maxLength={1000}
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              onBlur={() => validateField('reason')}
              hasError={Boolean(errors.reason)}
            />
          </Field>

          {liveMatch && (
            <div
              role="status"
              className={`rounded-[12px] p-3.5 flex items-start gap-2.5 ${
                liveMatch.status === 'deducted'
                  ? 'bg-black text-text-on-black'
                  : 'bg-soft border border-black text-black'
              }`}
            >
              {liveMatch.status === 'deducted' && (
                <Check className="w-4 h-4 shrink-0 mt-1 text-french-beige" strokeWidth={1.75} />
              )}
              <span>
                {liveMatch.status === 'deducted'
                  ? t('returns.liveMatchFound')
                  : t('returns.liveMatchNone')}
              </span>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={requestCloseModal} disabled={saving}>
              {t('app.cancel')}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {saving ? t('app.saving') : t('app.save')}
            </Button>
          </div>
        </form>
      </Modal>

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

      <HistoryPanel
        open={Boolean(historyReturnId)}
        onClose={() => setHistoryReturnId(null)}
        collectionPath={returnsCollectionPath}
        docId={historyReturnId}
        ownerId={user?.uid ?? null}
      />
    </div>
  );
};
