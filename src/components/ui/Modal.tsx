import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import React, { useEffect, useId } from 'react';
import { useT } from '../../i18n/LanguageProvider';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  zIndexClass?: string;
  children: React.ReactNode;
}

const openModalStack: string[] = [];
let savedBodyOverflow: string | null = null;

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'md:max-w-xl',
  zIndexClass = 'z-50',
  children,
}) => {
  const { t } = useT();
  const shouldReduceMotion = useReducedMotion();
  const modalId = useId();
  const titleId = `${modalId}-title`;

  useEffect(() => {
    if (!open) return;

    if (openModalStack.length === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openModalStack.push(modalId);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openModalStack[openModalStack.length - 1] === modalId) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      const idx = openModalStack.lastIndexOf(modalId);
      if (idx !== -1) {
        openModalStack.splice(idx, 1);
      }
      if (openModalStack.length === 0) {
        document.body.style.overflow = savedBodyOverflow ?? '';
        savedBodyOverflow = null;
      }
    };
  }, [open, onClose, modalId]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 ${zIndexClass} flex items-end md:items-center justify-center md:p-6`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <m.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{
              type: 'spring',
              stiffness: 360,
              damping: 30,
              duration: shouldReduceMotion ? 0.01 : undefined,
            }}
            className={`relative z-10 w-full ${maxWidthClass} h-[100dvh] md:h-auto md:max-h-[90dvh] bg-card md:rounded-[16px] border-0 md:border md:border-line shadow-card flex flex-col overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-line shrink-0 pt-[max(16px,env(safe-area-inset-top))] md:pt-4">
              <div className="min-w-0">
                <h2 id={titleId} className="font-bold text-text">
                  {title}
                </h2>
                {subtitle && <p className="text-text-muted mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('app.close')}
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 inline-flex items-center justify-center rounded-[12px] text-text-muted hover:text-text hover:bg-soft transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 pb-[max(24px,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
};
