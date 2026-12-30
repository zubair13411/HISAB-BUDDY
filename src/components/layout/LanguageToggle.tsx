import { m, useReducedMotion } from 'framer-motion';
import React from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { useT } from '../../i18n/LanguageProvider';
import type { Language } from '../../types';

interface LanguageToggleProps {
  floating?: boolean;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ floating = false }) => {
  const { lang, setLang, t } = useT();
  const { user, syncPreferredLanguage } = useAuth();
  const shouldReduceMotion = useReducedMotion();

  const handleSelect = (next: Language) => {
    if (next === lang) return;
    setLang(next);
    if (user) {
      void syncPreferredLanguage(next).catch(() => {
        // Offline or transient sync failures are harmless; localStorage keeps preference
      });
    }
  };

  const containerPosition = floating
    ? 'fixed top-[max(8px,env(safe-area-inset-top))] right-[max(12px,env(safe-area-inset-right))] z-50'
    : 'relative z-50';

  return (
    <div
      role="group"
      aria-label={t('lang.groupLabel')}
      className={`${containerPosition} inline-flex items-center p-0.5 sm:p-1 rounded-full bg-card border border-black shadow-card shrink-0`}
    >
      <button
        type="button"
        aria-pressed={lang === 'bn'}
        aria-label={t('lang.switchToBn')}
        onClick={() => handleSelect('bn')}
        className={`relative min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1 rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-100 ${
          lang === 'bn' ? 'text-text-on-black font-bold' : 'text-text-muted hover:text-text'
        }`}
      >
        {lang === 'bn' && (
          <m.span
            layoutId="hisab-lang-pill"
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { duration: 0.14, ease: [0.22, 1, 0.36, 1] }
            }
            className="absolute inset-0 rounded-full bg-black"
          />
        )}
        <span className="relative z-10">{t('lang.bn')}</span>
      </button>

      <button
        type="button"
        aria-pressed={lang === 'en'}
        aria-label={t('lang.switchToEn')}
        onClick={() => handleSelect('en')}
        className={`relative min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1 rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-100 ${
          lang === 'en' ? 'text-text-on-black font-bold' : 'text-text-muted hover:text-text'
        }`}
      >
        {lang === 'en' && (
          <m.span
            layoutId="hisab-lang-pill"
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { duration: 0.14, ease: [0.22, 1, 0.36, 1] }
            }
            className="absolute inset-0 rounded-full bg-black"
          />
        )}
        <span className="relative z-10">{t('lang.en')}</span>
      </button>
    </div>
  );
};
