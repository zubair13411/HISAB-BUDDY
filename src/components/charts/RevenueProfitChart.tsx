import { useReducedMotion } from 'framer-motion';
import React from 'react';
import {
  Area,
  AreaChart,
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

interface RevenueProfitChartProps {
  data: TimeSeriesPoint[];
  range: TimeRange;
}

export const RevenueProfitChart: React.FC<RevenueProfitChartProps> = ({ data, range }) => {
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
    <div className="w-full h-[280px] sm:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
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
            content={({ active, payload, label }) => {
              if (!active || !payload || payload.length === 0) return null;
              const rev = Number(payload.find((p) => p.dataKey === 'netRevenue')?.value ?? 0);
              const prof = Number(payload.find((p) => p.dataKey === 'netProfit')?.value ?? 0);
              return (
                <div className="rounded-[12px] bg-card border border-black px-3.5 py-2.5 shadow-card space-y-1">
                  <div className="font-bold text-text">{String(label ?? '')}</div>
                  <div className="flex items-center justify-between gap-4 text-text">
                    <span>{t('dashboard.kpiRevenue')}</span>
                    <span className="font-bold tabular-nums">{formatMoney(rev, lang)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-text-muted">
                    <span>{t('dashboard.kpiProfit')}</span>
                    <span className="font-bold tabular-nums">{formatMoney(prof, lang)}</span>
                  </div>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="netRevenue"
            name={t('dashboard.kpiRevenue')}
            stroke={CHART_COLORS.series1}
            strokeWidth={2.2}
            fill={CHART_COLORS.series1}
            fillOpacity={0.08}
            isAnimationActive={!shouldReduceMotion}
          />
          <Area
            type="monotone"
            dataKey="netProfit"
            name={t('dashboard.kpiProfit')}
            stroke={CHART_COLORS.series2}
            strokeWidth={2.2}
            strokeDasharray="6 4"
            fill={CHART_COLORS.series2}
            fillOpacity={0.14}
            isAnimationActive={!shouldReduceMotion}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
