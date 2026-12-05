import { useEffect } from 'react';
import { useProfiles } from './profiles-store';

/**
 * Asks for the profiles the first time a screen needs them. Only when nothing was asked yet: a
 * failure shows a retry button, it does not loop.
 */
export function useLoadProfiles() {
  const load = useProfiles((state) => state.load);
  useEffect(() => {
    if (useProfiles.getState().status === 'idle') void load();
  }, [load]);
}
