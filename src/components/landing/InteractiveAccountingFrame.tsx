import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useT } from '../../i18n/LanguageProvider';

const LazyAccountingScene3D = lazy(() => import('./AccountingScene3D'));

const ScenePlaceholder: React.FC = () => {
  const { t } = useT();
  return (
    <div
      aria-hidden="true"
      className="aspect-[4/3] w-full rounded-[16px] border border-rodeo-dust/25 bg-[#0D0B09] flex items-center justify-center"
    >
      <div className="text-center space-y-2">
        <div className="text-[18px] font-bold tracking-[0.2em] text-text-on-black/80">
          {t('app.wordmark')}
        </div>
        <div className="h-[2px] w-16 mx-auto bg-french-beige/70" />
      </div>
    </div>
  );
};

export const InteractiveAccountingFrame: React.FC = () => {
  const { t } = useT();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const activate = () => {
      if (!cancelled) setReady(true);
    };

    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(activate, { timeout: 220 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }

    const timer = window.setTimeout(activate, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col justify-center gap-3">
      {ready ? (
        <Suspense fallback={<ScenePlaceholder />}>
          <LazyAccountingScene3D />
        </Suspense>
      ) : (
        <ScenePlaceholder />
      )}

      <p className="text-right text-rodeo-dust/80 text-[13px] select-none">
        {t('landing.interactiveHint')}
      </p>
    </div>
  );
};
