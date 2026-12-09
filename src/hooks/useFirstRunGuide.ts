/**
 * Hook tracking dismissal of the first-run 3-step guide in sessionStorage.
 */
import { useCallback, useState } from 'react';

const GUIDE_STORAGE_KEY = 'mandisetu:guide-dismissed:v1';

function readDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(GUIDE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Returns `[dismissed, dismiss]` for the low-digital-literacy first-run guide.
 */
export function useFirstRunGuide(): [boolean, () => void] {
  const [dismissed, setDismissed] = useState<boolean>(readDismissed);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(GUIDE_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  return [dismissed, dismiss];
}
