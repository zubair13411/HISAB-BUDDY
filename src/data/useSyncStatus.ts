import { useEffect, useState } from 'react';
import type { SyncState } from '../types';

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return online;
}

export function deriveSyncState(online: boolean, hasPendingWrites: boolean): SyncState {
  if (!online) return 'offline';
  if (hasPendingWrites) return 'saving';
  return 'synced';
}
