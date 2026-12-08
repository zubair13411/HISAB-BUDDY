import React from 'react';
import { formatDate, formatMoney, formatTime } from '../i18n/format';
import { useT } from '../i18n/LanguageProvider';

export interface ReceiptData {
  businessName: string;
  invoiceNo?: string;
  parcelId?: string;
  date: Date;
  customerName: string;
  phone: string;
  fullAddress: string;
  thana: string;
  district: string;
  city: string;
  amountToPay: number;
}

interface ReceiptProps {
  data: ReceiptData;
  exportRef?: React.RefObject<HTMLDivElement | null>;
  printId?: string;
}

const ZigzagEdge: React.FC<{ flip?: boolean }> = ({ flip = false }) => {
  const teeth = 24;
  const width = 320;
  const step = width / teeth;
  const points: string[] = [];

  if (!flip) {
    points.push(`0,10`);
    for (let i = 0; i < teeth; i += 1) {
      const xMid = (i + 0.5) * step;
      const xEnd = (i + 1) * step;
      points.push(`${xMid.toFixed(2)},2`);
      points.push(`${xEnd.toFixed(2)},10`);
    }
    points.push(`320,10`);
  } else {
    points.push(`0,0`);
    for (let i = 0; i < teeth; i += 1) {
      const xMid = (i + 0.5) * step;
      const xEnd = (i + 1) * step;
      points.push(`${xMid.toFixed(2)},8`);
      points.push(`${xEnd.toFixed(2)},0`);
    }
    points.push(`320,0`);
  }

  return (
    <svg
      viewBox="0 0 320 10"
      preserveAspectRatio="none"
      className="block w-full h-[10px]"
      aria-hidden="true"
    >
      <polygon points={points.join(' ')} fill="var(--card)" />
    </svg>
  );
};

export const Receipt: React.FC<ReceiptProps> = ({ data, exportRef, printId }) => {
  const { lang, t } = useT();

  const addressParts = [data.fullAddress, data.thana, data.district, data.city]
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      ref={exportRef}
      className="p-6 bg-rodeo-dust rounded-[16px] flex justify-center overflow-x-auto"
    >
      <div
        id={printId}
        className="receipt-root w-full max-w-[330px] text-black drop-shadow-[0_12px_28px_rgba(0,0,0,0.18)]"
      >
        <ZigzagEdge />

        <div className="receipt-paper-grain px-5 py-4 space-y-3.5 text-black">
          <div className="text-center space-y-1 pb-3 border-b border-dashed border-black">
            <div className="font-bold tracking-[0.14em] uppercase break-words text-black">
              {data.businessName || t('app.wordmark')}
            </div>
            <div className="text-text-muted font-bold">{t('receipt.invoice')}</div>
          </div>

          <div className="space-y-1.5 pb-3 border-b border-dashed border-black">
            {data.invoiceNo?.trim() ? (
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-text-muted shrink-0">{t('receipt.invoiceNo')}</span>
                <span className="font-bold tabular-nums text-right break-all">
                  {data.invoiceNo.trim()}
                </span>
              </div>
            ) : null}
            {data.parcelId?.trim() ? (
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-text-muted shrink-0">{t('receipt.parcelId')}</span>
                <span className="font-bold tabular-nums text-right break-all">
                  {data.parcelId.trim()}
                </span>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-text-muted shrink-0">{t('receipt.date')}</span>
              <span className="tabular-nums text-right">{formatDate(data.date, lang)}</span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-text-muted shrink-0">{t('receipt.time')}</span>
              <span className="tabular-nums text-right">{formatTime(data.date, lang)}</span>
            </div>
          </div>

          <div className="space-y-1 pb-3 border-b border-dashed border-black">
            <div className="text-text-muted">{t('receipt.customer')}</div>
            <div className="font-bold break-words">{data.customerName || '—'}</div>
            <div className="tabular-nums break-all">{data.phone || '—'}</div>
          </div>

          <div className="space-y-1 pb-3 border-b border-dashed border-black">
            <div className="text-text-muted">{t('receipt.deliverTo')}</div>
            <div className="break-words">
              {addressParts.length > 0 ? addressParts.join(', ') : '—'}
            </div>
          </div>

          <div className="py-2.5 border-t-2 border-b-2 border-double border-black flex items-baseline justify-between gap-3">
            <span className="font-bold shrink-0">{t('receipt.amountToPay')}</span>
            <span className="font-bold tabular-nums text-right">
              {formatMoney(data.amountToPay, lang)}
            </span>
          </div>

          <div className="pt-2 text-center space-y-2">
            <p className="text-text">{t('receipt.thankYou')}</p>
            <div className="font-bold tracking-[0.08em] break-words text-black">
              {data.businessName || t('app.wordmark')}
            </div>
          </div>
        </div>

        <ZigzagEdge flip />
      </div>
    </div>
  );
};
