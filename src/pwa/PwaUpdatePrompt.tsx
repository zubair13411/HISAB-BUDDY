import React, { useEffect } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useToast } from '../components/ui/Toast';
import { hasUnsavedForms } from '../lib/unsavedRegistry';

const UPDATE_INTERVAL_MS = 60 * 60 * 1000;

export const PwaUpdatePrompt: React.FC = () => {
  const { showToast } = useToast();

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    if (import.meta.env.DEV) {
      void navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) {
          if (reg.active?.scriptURL.includes('dev-sw')) {
            void reg.unregister();
          }
        }
      });
      return;
    }

    let registrationRef: ServiceWorkerRegistration | undefined;

    const triggerUpdateCheck = () => {
      if (!registrationRef || !navigator.onLine) return;
      void registrationRef.update().catch(() => {
        // Ignore transient offline update check failures
      });
    };

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        showToast('pwa.updateReady', 'success', {
          sticky: true,
          idKey: 'pwa.updateReady',
          action: {
            labelKey: 'pwa.updateAction',
            onClick: () => {
              if (hasUnsavedForms()) {
                showToast('app.unsavedWarning', 'error');
                return;
              }
              void updateSW(true);
            },
          },
        });
      },
      onRegisteredSW(_swUrl, registration) {
        registrationRef = registration;
        if (registration) {
          triggerUpdateCheck();
        }
      },
    });

    const intervalId = window.setInterval(triggerUpdateCheck, UPDATE_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerUpdateCheck();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [showToast]);

  return null;
};
