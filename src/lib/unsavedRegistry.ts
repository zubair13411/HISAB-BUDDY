import { useEffect } from 'react';

const dirtyIds = new Set<string>();

export function setUnsavedState(id: string, dirty: boolean): void {
  if (dirty) {
    dirtyIds.add(id);
  } else {
    dirtyIds.delete(id);
  }
}

export function hasUnsavedForms(): boolean {
  return dirtyIds.size > 0;
}

export function useRegisterUnsaved(id: string, dirty: boolean): void {
  useEffect(() => {
    setUnsavedState(id, dirty);
    return () => {
      setUnsavedState(id, false);
    };
  }, [id, dirty]);
}
