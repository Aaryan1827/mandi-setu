import { useEffect, useState } from 'react';

/**
 * Debounces a rapidly changing value to avoid redundant calculations or requests.
 *
 * @param value - Current value to debounce.
 * @param delayMs - Delay in milliseconds.
 * @returns Debounced value.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
