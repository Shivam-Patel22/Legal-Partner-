'use client';

import { useEffect, useState } from 'react';

/**
 * Returns true only after `isLoading` stays true continuously for `delayMs` (default 2000ms).
 * Fast operations (< 2s) never flash a spinner; timers are always cleaned up on settle or unmount.
 */
export function useDelayedLoading(isLoading: boolean, delayMs = 2000): boolean {
  const [showLoader, setShowLoader] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShowLoader(false);
      return;
    }
    const timer = setTimeout(() => setShowLoader(true), delayMs);
    return () => clearTimeout(timer);
  }, [isLoading, delayMs]);

  return showLoader;
}
