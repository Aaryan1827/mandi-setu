import type { Language } from './types';

const formatters: Record<Language, Intl.NumberFormat> = {
  en: new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }),
  hi: new Intl.NumberFormat('hi-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }),
  mr: new Intl.NumberFormat('mr-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }),
};

/**
 * Formats an INR monetary estimate according to the active locale.
 *
 * @param amount - Monetary amount in INR.
 * @param language - Active UI language.
 * @returns Formatted currency string (e.g., "₹42,500").
 */
export function formatInr(amount: number, language: Language): string {
  return formatters[language].format(Math.round(amount));
}
