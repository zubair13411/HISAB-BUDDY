import { ArrowRight } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { TranslationKey } from '../../i18n/en';
import { formatDateTime, formatMoney } from '../../i18n/format';
import { useT } from '../../i18n/LanguageProvider';
import { fetchHistory } from '../../lib/history';
import type { HistoryEntry, Platform } from '../../types';
import { Modal } from './Modal';

interface HistoryPanelProps {
  open: boolean;
  onClose: () => void;
  collectionPath: string;
  docId: string | null;
  ownerId: string | null;
  title?: string;
}

const MONEY_FIELDS = new Set([
  'sellingPrice',
  'profit',
  'amountToPay',
  'productAmount',
  'profitLost',
]);

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  open,
  onClose,
  collectionPath,
  docId,
  ownerId,
  title,
}) => {
  const { lang, t } = useT();
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || !docId || !ownerId) return;
    let active = true;
    setLoading(true);
    setFailed(false);

    fetchHistory(collectionPath, docId, ownerId)
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, collectionPath, docId, ownerId]);

  const formatFieldLabel = (field: string): string => {
    const key = `field.${field}` as TranslationKey;
    const translated = t(key);
    return translated === key ? field : translated;
  };

  const formatFieldValue = (field: string, value: unknown): string => {
    if (value === null || value === undefined || value === '') return '—';
    if (field === 'platform') {
      const pKey = `platform.${String(value) as Platform}` as TranslationKey;
      return t(pKey);
    }
    if (MONEY_FIELDS.has(field) && typeof value === 'number') {
      return formatMoney(value, lang);
    }
    return String(value);
  };

  return (
    <Modal open={open} onClose={onClose} title={title ?? t('history.title')}>
      {!ownerId ? (
        <p className="text-text-muted py-4">{t('preview.historyNote')}</p>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-20 rounded-[12px] bg-soft animate-pulse" />
          ))}
        </div>
      ) : failed ? (
        <p className="text-error">{t('history.loadError')}</p>
      ) : entries.length === 0 ? (
        <p className="text-text-muted py-4">{t('history.empty')}</p>
      ) : (
        <ol className="space-y-4">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="rounded-[12px] border border-line bg-page p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-text-muted">
                <span className="font-bold text-text">
                  {t('history.revisionLabel', { rev: entry.revisionFrom || 1 })}
                </span>
                <span className="tabular-nums">{formatDateTime(entry.editedAt, lang)}</span>
              </div>

              <div className="space-y-2 border-t border-line pt-2.5">
                {entry.changedFields.map((field) => (
                  <div key={field} className="space-y-1">
                    <div className="font-bold text-text">{formatFieldLabel(field)}</div>
                    <div className="flex flex-wrap items-center gap-2 text-text">
                      <span className="text-text-muted break-words">
                        {t('history.before')}: {formatFieldValue(field, entry.before[field])}
                      </span>
                      <ArrowRight className="w-4 h-4 text-text-muted shrink-0" strokeWidth={1.5} />
                      <span className="text-text font-bold break-words">
                        {t('history.after')}: {formatFieldValue(field, entry.after[field])}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
};
