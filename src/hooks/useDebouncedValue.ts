/**
 * Debounces rapidly changing values to minimize redundant calculations.
 */
import { useEffect, useState } from 'react';

/**
 * Returns a debounced copy of `value` after `delayMs` milliseconds.
 *
 * @param value - Input value to debounce.
 * @param delayMs - Delay duration in milliseconds.
 * @returns Debounced value.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
