import type { Language } from '../lib/types';
import { en, hi, mr, type TranslationKeys } from './translations';

const DICTIONARIES: Record<Language, Record<TranslationKeys, string>> = {
  en,
  hi,
  mr,
};

/**
 * Returns the translation dictionary for the given language.
 *
 * @param language - Active UI language ('en', 'hi', or 'mr').
 * @returns Dictionary mapping translation keys to localized strings.
 */
export function getTranslations(language: Language): Record<TranslationKeys, string> {
  return DICTIONARIES[language];
}

export { en, hi, mr, type TranslationKeys };
