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
import type { TranslationKey } from '../../i18n/en';
import { formatCount, formatMoney } from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';
import type { PlatformStat } from '../../lib/calc';

interface PlatformSalesChartProps {
  stats: PlatformStat[];
}

export const PlatformSalesChart: React.FC<PlatformSalesChartProps> = ({ stats }) => {
  const { lang, t } = useT();
  const shouldReduceMotion = useReducedMotion();

  const data = stats.map((s) => ({
    ...s,
    label: t(`platform.${s.platform}` as TranslationKey),
  }));

  return (
    <div className="w-full h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 6, right: 16, left: 8, bottom: 6 }}
        >
          <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            stroke={CHART_COLORS.textMuted}
            tick={{ fill: CHART_COLORS.textMuted, fontSize: 15 }}
            tickLine={false}
            axisLine={{ stroke: CHART_COLORS.grid }}
            tickFormatter={(v) => formatMoney(Number(v), lang)}
          />
          <YAxis
            type="category"
            dataKey="label"
            stroke={CHART_COLORS.series1}
            tick={{ fill: CHART_COLORS.text, fontSize: 15 }}
            tickLine={false}
            axisLine={false}
            width={112}
          />
          <Tooltip
            cursor={{ fill: 'var(--soft)' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const row = payload[0]?.payload as (PlatformStat & { label: string }) | undefined;
              if (!row) return null;
              return (
                <div className="rounded-[12px] bg-card border border-black px-3.5 py-2.5 shadow-card space-y-1">
                  <div className="font-bold text-text">{row.label}</div>
                  <div className="text-text tabular-nums">
                    {formatMoney(row.revenue, lang)}
                  </div>
                  <div className="text-text-muted tabular-nums">
                    {t('dashboard.salesCountLabel', {
                      count: formatCount(row.salesCount, lang),
                    })}
                  </div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="revenue"
            fill={CHART_COLORS.series1}
            radius={[0, 6, 6, 0]}
            barSize={24}
            isAnimationActive={!shouldReduceMotion}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
