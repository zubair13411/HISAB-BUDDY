import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGE_STORAGE_KEY } from '../constants';
import type { Language } from '../types';
import { en, type TranslationDictionary, type TranslationKey } from './en';

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

let cachedBn: TranslationDictionary | null = null;
let bnLoadPromise: Promise<TranslationDictionary> | null = null;

export function ensureBengaliLoaded(): Promise<TranslationDictionary> {
  if (cachedBn) return Promise.resolve(cachedBn);
  if (!bnLoadPromise) {
    bnLoadPromise = import('./bn').then((mod) => {
      cachedBn = mod.bn;
      return mod.bn;
    });
  }
  return bnLoadPromise;
}

export function readInitialLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'bn' || stored === 'en') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);
  const [bnDict, setBnDict] = useState<TranslationDictionary | null>(() => cachedBn);

  useEffect(() => {
    document.documentElement.lang = lang;
    let active = true;
    if (lang === 'bn') {
      void import('./bengaliFonts');
      if (!cachedBn) {
        void ensureBengaliLoaded().then((dict) => {
          if (active) setBnDict(dict);
        });
      }
    }
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors
    }
    return () => {
      active = false;
    };
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    if (next === 'bn' && !cachedBn) {
      void ensureBengaliLoaded().then((dict) => {
        setBnDict(dict);
      });
    }
    setLangState(next);
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>): string => {
      const dict = lang === 'bn' && bnDict ? bnDict : en;
      let text: string = dict[key] ?? en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        }
      }
      return text;
    },
    [lang, bnDict],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, t }),
    [lang, setLang, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useT() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useT must be used inside LanguageProvider');
  }
  return ctx;
}
