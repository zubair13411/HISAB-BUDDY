import { Lock } from 'lucide-react';
import React, { useMemo } from 'react';
import { Counter } from '../../components/ui/Counter';
import { EmptyState } from '../../components/ui/EmptyState';
import { Reveal } from '../../components/ui/Reveal';
import { useData } from '../../data/DataProvider';
import { formatDate, formatMoney } from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';
import {
  calculateTotals,
  effectiveReturns,
  type EffectiveReturn,
} from '../../lib/calc';
import type { ReturnRecord, SaleRecord } from '../../types';

export const TotalProfitPage: React.FC = () => {
  const { lang, t } = useT();
  const { sales, returns, loading } = useData();

  const totals = useMemo(() => calculateTotals(sales, returns), [sales, returns]);
  const effectiveList = useMemo(
    () => effectiveReturns(sales, returns),
    [sales, returns],
  );
  const saleById = useMemo(
    () => new Map(sales.map((s) => [s.id, s])),
    [sales],
  );

  const { deductedItems, notDeductedItems } = useMemo(() => {
    const effById = new Map(effectiveList.map((e) => [e.returnId, e]));
    const deducted: Array<{
      ret: ReturnRecord;
      eff: EffectiveReturn;
      matchedSale: SaleRecord;
    }> = [];
    const notDeducted: ReturnRecord[] = [];

    for (const ret of returns) {
      const eff = effById.get(ret.id);
      const matchedSale = eff?.matchedSaleId
        ? saleById.get(eff.matchedSaleId)
        : undefined;
      if (eff && eff.status === 'deducted' && matchedSale) {
        deducted.push({ ret, eff, matchedSale });
      } else {
        notDeducted.push(ret);
      }
    }
    return { deductedItems: deducted, notDeductedItems: notDeducted };
  }, [returns, effectiveList, saleById]);

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="space-y-2">
          <h1 className="font-bold text-text">{t('profit.title')}</h1>
          <p className="inline-flex items-center gap-2 text-text-muted">
            <Lock className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{t('totals.lockedNote')}</span>
          </p>
        </div>
      </Reveal>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-[16px] bg-soft animate-pulse" />
          ))}
        </div>
      ) : sales.length === 0 && returns.length === 0 ? (
        <EmptyState title={t('profit.title')} body={t('totals.emptyBody')} />
      ) : (
        <div className="space-y-6">
          {/* Saved sales */}
          <Reveal>
            <section className="rounded-[16px] bg-card border border-line shadow-card overflow-hidden">
              <div className="px-5 py-4 border-b border-line font-bold text-text">
                {t('totals.salesSection')}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-black text-text-on-black">
                      <th className="py-3 px-5 font-bold">{t('app.date')}</th>
                      <th className="py-3 px-5 font-bold">{t('sales.customerName')}</th>
                      <th className="py-3 px-5 font-bold">{t('sales.productName')}</th>
                      <th className="py-3 px-5 font-bold text-right">{t('sales.profit')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {sales.map((s) => (
                      <tr key={s.id} className="odd:bg-card even:bg-page hover:bg-soft transition-colors">
                        <td className="py-3 px-5 tabular-nums text-text-muted whitespace-nowrap">
                          {formatDate(s.createdAt, lang)}
                        </td>
                        <td className="py-3 px-5 text-text">{s.customerName}</td>
                        <td className="py-3 px-5 text-text">{s.productName}</td>
                        <td className="py-3 px-5 tabular-nums text-right font-bold text-text whitespace-nowrap">
                          {formatMoney(s.profit, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-line">
                {sales.map((s) => (
                  <div key={s.id} className="p-4 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-text break-words">{s.customerName}</span>
                      <span className="font-bold tabular-nums text-text shrink-0">
                        {formatMoney(s.profit, lang)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 text-text-muted">
                      <span>{s.productName}</span>
                      <span className="tabular-nums shrink-0">{formatDate(s.createdAt, lang)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>

          {/* Returned profit deducted */}
          <Reveal>
            <section className="rounded-[16px] bg-card border border-line shadow-card overflow-hidden">
              <div className="px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-text">
                  {t('totals.profitReturnsDeducted')}
                </span>
                <span className="font-bold tabular-nums text-text">
                  {t('totals.returnsSubtotal')}: {formatMoney(-totals.returnedProfit, lang)}
                </span>
              </div>

              {deductedItems.length === 0 ? (
                <p className="px-5 py-5 text-text-muted">{t('totals.noReturns')}</p>
              ) : (
                <>
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="bg-black text-text-on-black">
                          <th className="py-3 px-5 font-bold">{t('app.date')}</th>
                          <th className="py-3 px-5 font-bold">{t('returns.customerName')}</th>
                          <th className="py-3 px-5 font-bold">{t('returns.productName')}</th>
                          <th className="py-3 px-5 font-bold text-right">{t('returns.profitLost')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {deductedItems.map(({ ret, eff, matchedSale }) => (
                          <tr key={ret.id} className="odd:bg-card even:bg-page hover:bg-soft transition-colors">
                            <td className="py-3 px-5 tabular-nums text-text-muted whitespace-nowrap">
                              {formatDate(ret.createdAt, lang)}
                            </td>
                            <td className="py-3 px-5 text-text">
                              <div>{matchedSale.customerName}</div>
                              <div className="text-text-muted tabular-nums">{matchedSale.phone}</div>
                            </td>
                            <td className="py-3 px-5 text-text">
                              <div>{matchedSale.productName}</div>
                              <div className="text-text-muted tabular-nums">
                                {formatDate(matchedSale.createdAt, lang)} ·{' '}
                                {formatMoney(matchedSale.profit, lang)}
                              </div>
                            </td>
                            <td className="py-3 px-5 tabular-nums text-right font-bold text-text whitespace-nowrap">
                              {formatMoney(-eff.deductedProfit, lang)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="md:hidden divide-y divide-line">
                    {deductedItems.map(({ ret, eff, matchedSale }) => (
                      <div key={ret.id} className="p-4 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-bold text-text break-words">
                            {matchedSale.customerName}
                          </span>
                          <span className="font-bold tabular-nums text-text shrink-0">
                            {formatMoney(-eff.deductedProfit, lang)}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 text-text-muted">
                          <span>
                            {matchedSale.productName} ·{' '}
                            <span className="tabular-nums">{matchedSale.phone}</span>
                          </span>
                          <span className="tabular-nums shrink-0">
                            {formatDate(ret.createdAt, lang)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </Reveal>

          {/* Recorded but not deducted */}
          {notDeductedItems.length > 0 && (
            <Reveal>
              <section className="rounded-[16px] bg-soft border border-line-strong overflow-hidden">
                <div className="px-5 py-4 border-b border-line-strong font-bold text-black">
                  {t('totals.notDeductedSection')}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-rodeo-dust text-black">
                        <th className="py-3 px-5 font-bold">{t('app.date')}</th>
                        <th className="py-3 px-5 font-bold">{t('returns.customerName')}</th>
                        <th className="py-3 px-5 font-bold">{t('returns.productName')}</th>
                        <th className="py-3 px-5 font-bold text-right">{t('returns.profitLost')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {notDeductedItems.map((r) => (
                        <tr key={r.id} className="odd:bg-card even:bg-page text-text-muted hover:bg-soft transition-colors">
                          <td className="py-3 px-5 tabular-nums whitespace-nowrap">
                            {formatDate(r.createdAt, lang)}
                          </td>
                          <td className="py-3 px-5">
                            <div>{r.customerName}</div>
                            <div className="tabular-nums">{r.phone}</div>
                          </td>
                          <td className="py-3 px-5">
                            <div>{r.productName}</div>
                            <div>{t('totals.noMatchingSaleReason')}</div>
                          </td>
                          <td className="py-3 px-5 tabular-nums text-right whitespace-nowrap">
                            {formatMoney(r.profitLost, lang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="md:hidden divide-y divide-line">
                  {notDeductedItems.map((r) => (
                    <div key={r.id} className="p-4 space-y-1.5 text-text-muted bg-card">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-bold break-words">{r.customerName}</span>
                        <span className="tabular-nums shrink-0">
                          {formatMoney(r.profitLost, lang)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span>
                          {r.productName} · {t('totals.noMatchingSaleReason')}
                        </span>
                        <span className="tabular-nums shrink-0">
                          {formatDate(r.createdAt, lang)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          {/* Final Total Profit */}
          <Reveal>
            <section className="rounded-[16px] bg-black border-2 border-black p-5 sm:p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
              <span className="font-bold tracking-[0.06em] uppercase text-text-on-black">
                {t('totals.finalProfit')}
              </span>
              <span className="font-bold text-french-beige">
                <Counter value={totals.netProfit} kind="money" />
              </span>
            </section>
          </Reveal>
        </div>
      )}
    </div>
  );
};
