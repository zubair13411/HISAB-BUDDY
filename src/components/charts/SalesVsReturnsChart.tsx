import { useReducedMotion } from 'framer-motion';
import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_COLORS } from '../../constants';
import {
  formatMoney,
  formatShortDay,
  formatShortMonth,
} from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';
import type { TimeRange, TimeSeriesPoint } from '../../lib/calc';

interface SalesVsReturnsChartProps {
  data: TimeSeriesPoint[];
  range: TimeRange;
}

export const SalesVsReturnsChart: React.FC<SalesVsReturnsChartProps> = ({ data, range }) => {
  const { lang, t } = useT();
  const shouldReduceMotion = useReducedMotion();

  const chartData = data.map((point) => ({
    ...point,
    label:
      range === 'year'
        ? formatShortMonth(point.date, lang)
        : formatShortDay(point.date, lang),
  }));

  return (
    <div className="w-full h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            stroke={CHART_COLORS.textMuted}
            tick={{ fill: CHART_COLORS.textMuted, fontSize: 15 }}
            tickLine={false}
            axisLine={{ stroke: CHART_COLORS.grid }}
            minTickGap={18}
          />
          <YAxis
            stroke={CHART_COLORS.textMuted}
            tick={{ fill: CHART_COLORS.textMuted, fontSize: 15 }}
            tickLine={false}
            axisLine={false}
            width={88}
            tickFormatter={(v) => formatMoney(Number(v), lang)}
          />
          <Tooltip
            cursor={{ fill: 'var(--soft)' }}
            content={({ active, payload, label }) => {
              if (!active || !payload || payload.length === 0) return null;
              const gross = Number(payload.find((p) => p.dataKey === 'grossRevenue')?.value ?? 0);
              const ret = Number(payload.find((p) => p.dataKey === 'returnedAmount')?.value ?? 0);
              return (
                <div className="rounded-[12px] bg-card border border-black px-3.5 py-2.5 shadow-card space-y-1">
                  <div className="font-bold text-text">{String(label ?? '')}</div>
                  <div className="flex items-center justify-between gap-4 text-text">
                    <span>{t('dashboard.grossSales')}</span>
                    <span className="font-bold tabular-nums">{formatMoney(gross, lang)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-text-muted">
                    <span>{t('dashboard.returnsLabel')}</span>
                    <span className="font-bold tabular-nums">{formatMoney(ret, lang)}</span>
                  </div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="grossRevenue"
            name={t('dashboard.grossSales')}
            fill={CHART_COLORS.series1}
            radius={[6, 6, 0, 0]}
            isAnimationActive={!shouldReduceMotion}
          />
          <Bar
            dataKey="returnedAmount"
            name={t('dashboard.returnsLabel')}
            fill={CHART_COLORS.series2}
            radius={[6, 6, 0, 0]}
            isAnimationActive={!shouldReduceMotion}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
