import { Check, CloudOff, Loader2 } from 'lucide-react';
import React from 'react';
import { useT } from '../../i18n/LanguageProvider';
import type { SyncState } from '../../types';

interface SyncBadgeProps {
  state: SyncState;
  compact?: boolean;
  onBlack?: boolean;
}

export const SyncBadge: React.FC<SyncBadgeProps> = ({
  state,
  compact = false,
  onBlack = false,
}) => {
  const { t } = useT();

  const label =
    state === 'offline'
      ? t('sync.offline')
      : state === 'saving'
        ? t('sync.saving')
        : t('sync.synced');

  const textClass = onBlack ? 'text-muted-on-black' : 'text-text-muted';
  const activeIconClass = onBlack ? 'text-french-beige' : 'text-french-beige';
  const offlineIconClass = onBlack ? 'text-muted-on-black' : 'text-text-muted';

  return (
    <div
      aria-live="polite"
      title={label}
      className={`inline-flex items-center gap-2 ${textClass} min-w-0`}
    >
      {state === 'offline' ? (
        <CloudOff className={`w-4 h-4 shrink-0 ${offlineIconClass}`} strokeWidth={1.5} />
      ) : state === 'saving' ? (
        <Loader2 className={`w-4 h-4 shrink-0 ${activeIconClass} animate-spin`} strokeWidth={1.5} />
      ) : (
        <span className="inline-flex items-center gap-1.5 shrink-0">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-french-beige"
          />
          <Check className={`w-4 h-4 shrink-0 ${activeIconClass}`} strokeWidth={1.75} />
        </span>
      )}
      {!compact && <span className="truncate">{label}</span>}
    </div>
  );
};
