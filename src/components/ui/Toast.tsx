import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { AlertCircle, Check } from 'lucide-react';
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { TranslationKey } from '../../i18n/en';
import { useT } from '../../i18n/LanguageProvider';

interface ToastAction {
  labelKey: TranslationKey;
  onClick: () => void;
}

interface ToastItem {
  id: number;
  messageKey?: TranslationKey;
  messageText?: string;
  vars?: Record<string, string | number>;
  variant: 'success' | 'error';
  action?: ToastAction;
  sticky?: boolean;
}

interface ShowToastOptions {
  vars?: Record<string, string | number>;
  action?: ToastAction;
  sticky?: boolean;
  idKey?: string;
}

interface ToastContextValue {
  showToast: (
    keyOrText: TranslationKey | string,
    variant?: 'success' | 'error',
    varsOrOptions?: Record<string, string | number> | ShowToastOptions,
  ) => number;
  dismissToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

function isOptionsObj(
  input: Record<string, string | number> | ShowToastOptions | undefined,
): input is ShowToastOptions {
  if (!input || typeof input !== 'object') return false;
  return 'action' in input || 'sticky' in input || 'vars' in input || 'idKey' in input;
}

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useT();
  const shouldReduceMotion = useReducedMotion();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (
      keyOrText: TranslationKey | string,
      variant: 'success' | 'error' = 'success',
      varsOrOptions?: Record<string, string | number> | ShowToastOptions,
    ): number => {
      const opts: ShowToastOptions = isOptionsObj(varsOrOptions)
        ? varsOrOptions
        : { vars: varsOrOptions };

      const id = Date.now() + Math.floor(Math.random() * 1000);
      const isKey = keyOrText.includes('.');

      setToasts((prev) => {
        const filtered = opts.idKey
          ? prev.filter((item) => item.messageKey !== keyOrText)
          : prev;
        return [
          ...filtered.slice(-2),
          {
            id,
            messageKey: isKey ? (keyOrText as TranslationKey) : undefined,
            messageText: isKey ? undefined : keyOrText,
            vars: opts.vars,
            variant,
            action: opts.action,
            sticky: opts.sticky,
          },
        ];
      });

      if (!opts.sticky) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, 3800);
      }

      return id;
    },
    [],
  );

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="no-print pointer-events-none fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 w-[calc(100%-32px)] max-w-md"
      >
        <AnimatePresence>
          {toasts.map((item) => {
            const text = item.messageKey
              ? t(item.messageKey, item.vars)
              : item.messageText ?? '';
            return (
              <m.div
                key={item.id}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                transition={{ duration: shouldReduceMotion ? 0.01 : 0.2 }}
                className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] shadow-card ${
                  item.variant === 'error'
                    ? 'bg-card border border-error text-error'
                    : 'bg-black border border-rodeo-dust/30 text-text-on-black'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.variant === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 text-error" strokeWidth={1.5} />
                  ) : (
                    <Check className="w-4 h-4 shrink-0 text-french-beige" strokeWidth={1.75} />
                  )}
                  <span className="break-words">{text}</span>
                </div>

                {item.action && (
                  <button
                    type="button"
                    onClick={() => {
                      item.action?.onClick();
                      dismissToast(item.id);
                    }}
                    className="shrink-0 min-h-[34px] px-3 py-1 rounded-[8px] bg-french-beige text-black font-bold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    {t(item.action.labelKey)}
                  </button>
                )}
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
