import { m, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { HeroArt } from '../../components/art/HeroArt';
import { PlatformSalesChart } from '../../components/charts/PlatformSalesChart';
import { RevenueProfitChart } from '../../components/charts/RevenueProfitChart';
import { SalesVsReturnsChart } from '../../components/charts/SalesVsReturnsChart';
import { Button } from '../../components/ui/Button';
import { Counter } from '../../components/ui/Counter';
import { Reveal } from '../../components/ui/Reveal';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { useData } from '../../data/DataProvider';
import { formatCount, formatMoney } from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';
import {
  buildTimeSeries,
  calculateMonthSummary,
  calculatePlatformStats,
  calculateTotals,
  rankCustomers,
  rankProducts,
  type RankSort,
  type TimeRange,
} from '../../lib/calc';
import { useIsLowEndDevice } from '../../lib/perf';

export const DashboardPage: React.FC = () => {
  const { lang, t } = useT();
  const { business } = useAuth();
  const { sales, returns, loading, isPreview } = useData();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const isLowEnd = useIsLowEndDevice();

  const [range, setRange] = useState<TimeRange>('week');
  const [customerSort, setCustomerSort] = useState<RankSort>('profit');
  const [productSort, setProductSort] = useState<RankSort>('profit');
  const [activeCustomerKey, setActiveCustomerKey] = useState<string | null>(null);
  const [activeProductKey, setActiveProductKey] = useState<string | null>(null);

  const totals = useMemo(() => calculateTotals(sales, returns), [sales, returns]);
  const monthSummary = useMemo(() => calculateMonthSummary(sales, returns), [sales, returns]);
  const platformStats = useMemo(() => calculatePlatformStats(sales), [sales]);
  const timeSeries = useMemo(
    () => buildTimeSeries(sales, returns, range),
    [sales, returns, range],
  );
  const topCustomers = useMemo(
    () => rankCustomers(sales, returns, customerSort, 10),
    [sales, returns, customerSort],
  );
  const topProducts = useMemo(
    () => rankProducts(sales, returns, productSort, 10),
    [sales, returns, productSort],
  );

  const heroTitle = isPreview
    ? t('overview.heroHeadline')
    : business?.businessName || t('app.wordmark');
  const isAsciiTitle = /^[\x20-\x7E]*$/.test(heroTitle);
  const titleWords = useMemo(() => heroTitle.split(' '), [heroTitle]);
  const titleChars = useMemo(() => Array.from(heroTitle), [heroTitle]);

  const hasAnySales = sales.length > 0 || returns.length > 0;

  const scrollToMetrics = () => {
    const el = document.getElementById('metrics');
    if (!el) return;
    el.scrollIntoView({
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="space-y-8">
      {/* 1. HERO */}
      <section
        id="overview"
        className="scroll-mt-24 relative min-h-[360px] sm:min-h-[400px] rounded-[16px] bg-black border border-black shadow-card overflow-hidden flex flex-col justify-between p-6 sm:p-10"
      >
        <HeroArt />

        <div className="relative z-10 max-w-2xl space-y-4">
          {isPreview && (
            <div className="text-french-beige font-bold tracking-[0.14em]">
              {t('app.wordmark')}
            </div>
          )}

          <h1
            className="font-bold tracking-[0.02em] text-text-on-black text-balance"
            aria-label={heroTitle}
          >
            {shouldReduceMotion || isLowEnd ? (
              heroTitle
            ) : isPreview || !isAsciiTitle ? (
              <span aria-hidden="true" className="inline-flex flex-wrap gap-x-[0.3em]">
                {titleWords.map((word, idx) => (
                  <m.span
                    key={`${heroTitle}-${idx}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.34,
                      delay: Math.min(idx * 0.06, 0.4),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="inline-block"
                  >
                    {word}
                  </m.span>
                ))}
              </span>
            ) : (
              <span aria-hidden="true">
                {titleChars.map((ch, idx) => (
                  <m.span
                    key={`${heroTitle}-${idx}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(idx * 0.022, 0.55),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="inline-block whitespace-pre"
                  >
                    {ch}
                  </m.span>
                ))}
              </span>
            )}
          </h1>

          <p className="text-rodeo-dust leading-relaxed max-w-xl">
            {isPreview ? t('overview.heroSub') : t('dashboard.greeting')}
          </p>

          <div className="pt-3 border-t border-rodeo-dust/25">
            {isPreview ? (
              <div className="flex flex-wrap items-center gap-4">
                <Button
                  variant="secondary"
                  onClick={() => navigate('/signup')}
                  className="bg-french-beige border-french-beige text-black hover:bg-rodeo-dust hover:border-rodeo-dust whitespace-nowrap"
                >
                  <span>{t('overview.heroPrimaryCta')}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Button>
                <button
                  type="button"
                  onClick={scrollToMetrics}
                  className="inline-flex items-center gap-2 text-text-on-black hover:text-french-beige transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
                >
                  <span>{t('overview.heroSecondaryCta')}</span>
                  <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            ) : loading ? (
              <div className="h-6 w-64 rounded-[8px] bg-rodeo-dust/20 animate-pulse" />
            ) : hasAnySales ? (
              <p className="font-bold text-french-beige">
                {t('dashboard.monthSummary', {
                  profit: formatMoney(monthSummary.netProfit, lang),
                  count: formatCount(monthSummary.salesCount, lang),
                })}
              </p>
            ) : (
              <div className="space-y-4">
                <p className="text-text-on-black">{t('dashboard.emptyHero')}</p>
                <Button
                  variant="primary"
                  onClick={() => navigate('/sales')}
                  className="border-rodeo-dust/60"
                >
                  {t('dashboard.recordFirstSale')}
                </Button>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={scrollToMetrics}
          className="relative z-10 pt-8 inline-flex items-center gap-2 text-rodeo-dust hover:text-text-on-black transition-colors w-fit cursor-pointer"
        >
          <m.span
            animate={shouldReduceMotion || isLowEnd ? undefined : { y: [0, 4, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex"
          >
            <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
          </m.span>
          <span>{t('dashboard.scrollCue')}</span>
        </button>
      </section>

      {/* 2. KPI STRIP */}
      <Reveal>
        <section
          id="metrics"
          className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          {[
            {
              label: t('dashboard.kpiRevenue'),
              value: totals.netRevenue,
              kind: 'money' as const,
              caption: isPreview ? t('preview.badgeLabel') : undefined,
            },
            {
              label: t('dashboard.kpiProfit'),
              value: totals.netProfit,
              kind: 'money' as const,
              caption: isPreview ? t('preview.badgeLabel') : undefined,
            },
            {
              label: t('dashboard.kpiSales'),
              value: totals.salesCount,
              kind: 'count' as const,
              caption: isPreview ? t('preview.badgeLabel') : undefined,
            },
            {
              label: t('dashboard.kpiReturns'),
              value: totals.returnsCount,
              kind: 'count' as const,
              caption:
                totals.notDeductedReturnsCount > 0
                  ? t('dashboard.returnsNotDeductedCaption', {
                      count: formatCount(totals.notDeductedReturnsCount, lang),
                    })
                  : undefined,
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="group rounded-[16px] bg-card border border-line hover:border-black p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="text-text-muted">{kpi.label}</div>
              <div className="mt-2 font-bold text-text tabular-nums">
                {loading ? (
                  <div className="h-6 w-24 rounded-[8px] bg-soft animate-pulse" />
                ) : (
                  <Counter value={kpi.value} kind={kpi.kind} />
                )}
              </div>
              {!loading && kpi.caption && (
                <div className="mt-1 text-text-muted">{kpi.caption}</div>
              )}
            </div>
          ))}
        </section>
      </Reveal>

      {/* 3. REVENUE AND PROFIT OVER TIME */}
      <Reveal className="perf-section">
        <section className="rounded-[16px] bg-card border border-line p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-text">{t('dashboard.chartOverTimeTitle')}</h2>
            <SegmentedControl
              ariaLabel={t('dashboard.chartOverTimeTitle')}
              layoutId="hisab-time-range"
              value={range}
              onChange={setRange}
              options={[
                { value: 'week', label: t('dashboard.rangeWeek') },
                { value: 'month', label: t('dashboard.rangeMonth') },
                { value: 'year', label: t('dashboard.rangeYear') },
              ]}
            />
          </div>

          {hasAnySales ? (
            <>
              <div className="flex flex-wrap items-center gap-5 text-text-muted">
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block w-5 h-[2px] bg-black" />
                  <span>{t('dashboard.kpiRevenue')}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block w-5 border-t-2 border-dashed border-french-beige" />
                  <span>{t('dashboard.kpiProfit')}</span>
                </span>
              </div>
              <RevenueProfitChart data={timeSeries} range={range} />
            </>
          ) : (
            <p className="text-text-muted py-8 text-center">{t('dashboard.chartEmpty')}</p>
          )}
        </section>
      </Reveal>

      {/* 4. PLATFORM + SALES VS RETURNS */}
      <div className="perf-section grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <Reveal className="h-full">
          <section className="rounded-[16px] bg-card border border-line p-5 sm:p-6 shadow-card space-y-4 h-full">
            <h2 className="font-bold text-text">{t('dashboard.chartPlatformTitle')}</h2>
            {sales.length > 0 ? (
              <PlatformSalesChart stats={platformStats} />
            ) : (
              <p className="text-text-muted py-8 text-center">{t('dashboard.chartEmpty')}</p>
            )}
          </section>
        </Reveal>

        <Reveal delay={0.05} className="h-full">
          <section className="rounded-[16px] bg-card border border-line p-5 sm:p-6 shadow-card space-y-4 h-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-text">{t('dashboard.chartSalesVsReturnsTitle')}</h2>
              <div className="flex items-center gap-4 text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded-[3px] bg-black" />
                  <span>{t('dashboard.grossSales')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded-[3px] bg-french-beige" />
                  <span>{t('dashboard.returnsLabel')}</span>
                </span>
              </div>
            </div>
            {hasAnySales ? (
              <SalesVsReturnsChart data={timeSeries} range={range} />
            ) : (
              <p className="text-text-muted py-8 text-center">{t('dashboard.chartEmpty')}</p>
            )}
          </section>
        </Reveal>
      </div>

      {/* 5. BEST CUSTOMERS & BEST-SELLING PRODUCTS (Rodeo Dust Section Band) */}
      <Reveal className="perf-section">
        <section className="rounded-[16px] bg-rodeo-dust border border-line-strong p-4 sm:p-6 shadow-card">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-black">{t('dashboard.bestCustomersTitle')}</h2>
                <SegmentedControl
                  ariaLabel={t('dashboard.bestCustomersTitle')}
                  layoutId="hisab-customer-sort"
                  value={customerSort}
                  onChange={setCustomerSort}
                  options={[
                    { value: 'profit', label: t('dashboard.byProfit') },
                    { value: 'count', label: t('dashboard.bySalesCount') },
                  ]}
                />
              </div>

              {topCustomers.length === 0 ? (
                <p className="text-black py-6 text-center rounded-[12px] bg-card border border-line">
                  {t('dashboard.rankingsEmpty')}
                </p>
              ) : (
                <ol className="space-y-2">
                  {topCustomers.map((item, idx) => {
                    const isOpen = activeCustomerKey === item.key;
                    const detail = t('dashboard.rankDetail', {
                      count: formatCount(item.salesCount, lang),
                      profit: formatMoney(item.netProfit, lang),
                    });
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveCustomerKey((prev) => (prev === item.key ? null : item.key))
                          }
                          className="group w-full min-h-[44px] py-2.5 px-3.5 rounded-[12px] bg-card border border-line hover:border-black transition-all duration-150 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="tabular-nums text-text-muted w-6 shrink-0">
                              {formatCount(idx + 1, lang)}.
                            </span>
                            <span className="font-bold text-text truncate transition-all duration-200 group-hover:tracking-[0.02em]">
                              {item.name}
                            </span>
                          </span>

                          <span
                            className={`rounded-[8px] bg-french-beige text-black px-2.5 py-0.5 font-bold tabular-nums transition-all duration-200 ${
                              isOpen
                                ? 'opacity-100 translate-x-0'
                                : 'opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0'
                            }`}
                          >
                            {detail}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-black">{t('dashboard.bestProductsTitle')}</h2>
                <SegmentedControl
                  ariaLabel={t('dashboard.bestProductsTitle')}
                  layoutId="hisab-product-sort"
                  value={productSort}
                  onChange={setProductSort}
                  options={[
                    { value: 'profit', label: t('dashboard.byProfit') },
                    { value: 'count', label: t('dashboard.bySalesCount') },
                  ]}
                />
              </div>

              {topProducts.length === 0 ? (
                <p className="text-black py-6 text-center rounded-[12px] bg-card border border-line">
                  {t('dashboard.rankingsEmpty')}
                </p>
              ) : (
                <ol className="space-y-2">
                  {topProducts.map((item, idx) => {
                    const isOpen = activeProductKey === item.key;
                    const detail = t('dashboard.rankDetail', {
                      count: formatCount(item.salesCount, lang),
                      profit: formatMoney(item.netProfit, lang),
                    });
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveProductKey((prev) => (prev === item.key ? null : item.key))
                          }
                          className="group w-full min-h-[44px] py-2.5 px-3.5 rounded-[12px] bg-card border border-line hover:border-black transition-all duration-150 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="tabular-nums text-text-muted w-6 shrink-0">
                              {formatCount(idx + 1, lang)}.
                            </span>
                            <span className="font-bold text-text truncate transition-all duration-200 group-hover:tracking-[0.02em]">
                              {item.name}
                            </span>
                          </span>

                          <span
                            className={`rounded-[8px] bg-french-beige text-black px-2.5 py-0.5 font-bold tabular-nums transition-all duration-200 ${
                              isOpen
                                ? 'opacity-100 translate-x-0'
                                : 'opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0'
                            }`}
                          >
                            {detail}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
};
