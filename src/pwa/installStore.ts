/**
 * Module-level store for Chromium's `beforeinstallprompt` event so listeners
 * are attached before React renders and never miss an early browser event.
 * HISAB BUDDY installs as a Progressive Web App (PWA) directly from the browser
 * without Play Store or App Store listings.
 */

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface InstallStoreSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isStandalone: boolean;
}

type Listener = () => void;

const listeners = new Set<Listener>();
const installedCallbacks = new Set<() => void>();

function checkStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaStandalone || iosStandalone;
}

let state: InstallStoreSnapshot = {
  deferredPrompt: null,
  isStandalone: checkStandalone(),
};

let initialized = false;

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

export function initPwaInstallListeners(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  state = {
    ...state,
    isStandalone: checkStandalone(),
  };

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    state = {
      ...state,
      deferredPrompt: event as BeforeInstallPromptEvent,
    };
    notify();
  });

  window.addEventListener('appinstalled', () => {
    state = {
      deferredPrompt: null,
      isStandalone: true,
    };
    notify();
    for (const cb of installedCallbacks) {
      cb();
    }
  });

  const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
  if (mediaQuery?.addEventListener) {
    mediaQuery.addEventListener('change', (ev) => {
      state = {
        ...state,
        isStandalone: ev.matches || checkStandalone(),
      };
      notify();
    });
  }
}

export function subscribeInstallStore(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function onAppInstalled(cb: () => void): () => void {
  installedCallbacks.add(cb);
  return () => {
    installedCallbacks.delete(cb);
  };
}

export function getInstallSnapshot(): InstallStoreSnapshot {
  return state;
}

export function clearDeferredPrompt(): void {
  if (!state.deferredPrompt) return;
  state = {
    ...state,
    deferredPrompt: null,
  };
  notify();
}
