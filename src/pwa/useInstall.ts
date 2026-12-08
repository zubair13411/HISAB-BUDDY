import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  clearDeferredPrompt,
  getInstallSnapshot,
  initPwaInstallListeners,
  onAppInstalled,
  subscribeInstallStore,
} from './installStore';

export type InstallGuideKind =
  | 'ios-safari'
  | 'ios-other'
  | 'in-app'
  | 'mac-safari'
  | 'unsupported-copy'
  | 'chromium-manual';

export const IOS_STANDALONE_TIP_SEEN_KEY = 'hisab_buddy_ios_standalone_tip_seen';

interface DeviceEnvironment {
  isIOS: boolean;
  isIOSSafari: boolean;
  isInAppBrowser: boolean;
  isMacSafari: boolean;
  isFirefox: boolean;
}

function detectEnvironment(): DeviceEnvironment {
  if (typeof navigator === 'undefined') {
    return {
      isIOS: false,
      isIOSSafari: false,
      isInAppBrowser: false,
      isMacSafari: false,
      isFirefox: false,
    };
  }

  const ua = navigator.userAgent.toLowerCase();
  const isIPadDesktopUA =
    navigator.platform === 'MacIntel' &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1;
  const isIOS = /iphone|ipad|ipod/.test(ua) || isIPadDesktopUA;

  const isInAppBrowser =
    /\b(fban|fbav|instagram|tiktok|musical_ly|bytedancewebview|line)\b/.test(ua) ||
    /;\s*wv\)/.test(ua);

  const isSafariEngine = /safari/.test(ua) && !/chrome|chromium|crios|edg|edgios|firefox|fxios|opr|opios/.test(ua);
  const isIOSSafari = isIOS && isSafariEngine;
  const isMacSafari = !isIOS && /macintosh/.test(ua) && isSafariEngine;
  const isFirefox = !isIOS && /firefox/.test(ua);

  return {
    isIOS,
    isIOSSafari,
    isInAppBrowser,
    isMacSafari,
    isFirefox,
  };
}

export function useInstall(onInstalled?: () => void) {
  const [snapshot, setSnapshot] = useState(() => {
    initPwaInstallListeners();
    return getInstallSnapshot();
  });

  useEffect(() => {
    initPwaInstallListeners();
    setSnapshot(getInstallSnapshot());
    const unsubStore = subscribeInstallStore(() => {
      setSnapshot(getInstallSnapshot());
    });
    const unsubInstalled = onInstalled ? onAppInstalled(onInstalled) : () => undefined;
    return () => {
      unsubStore();
      unsubInstalled();
    };
  }, [onInstalled]);

  const env = useMemo(() => detectEnvironment(), []);

  const canPromptInstall = Boolean(snapshot.deferredPrompt) && !snapshot.isStandalone;

  const guideKind: InstallGuideKind = useMemo(() => {
    if (env.isInAppBrowser) return 'in-app';
    if (env.isIOS && env.isIOSSafari) return 'ios-safari';
    if (env.isIOS) return 'ios-other';
    if (env.isMacSafari) return 'mac-safari';
    if (env.isFirefox) return 'unsupported-copy';
    return 'chromium-manual';
  }, [env]);

  const promptNativeInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = getInstallSnapshot().deferredPrompt;
    if (!promptEvent) return 'unavailable';
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      clearDeferredPrompt();
      if (outcome === 'accepted') {
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'dismissed';
    }
  }, []);

  return {
    isStandalone: snapshot.isStandalone,
    isInstalled: snapshot.isStandalone,
    canPromptInstall,
    isIOS: env.isIOS,
    guideKind,
    promptNativeInstall,
  };
}
