import type { Language } from '../lib/types';
import { en, hi, mr, type TranslationKeys } from './translations';

const DICTIONARIES: Record<Language, Record<TranslationKeys, string>> = {
  en,
  hi,
  mr,
};

/**
 * Supported pluralizable translation bases.
 */
export type PluralKey = 'trips' | 'quintals' | 'farmers';

/**
 * Returns the translation dictionary for the given language.
 *
 * @param language - Active UI language ('en', 'hi', or 'mr').
 * @returns Dictionary mapping translation keys to localized strings.
 */
export function getTranslations(language: Language): Record<TranslationKeys, string> {
  return DICTIONARIES[language];
}

/**
 * Creates a typed translator function `t('key')` for a given language.
 *
 * @param language - Active UI language ('en', 'hi', or 'mr').
 * @returns Function resolving translation keys to localized strings.
 */
export function createTranslator(language: Language): (key: TranslationKeys) => string {
  const dict = DICTIONARIES[language];
  return (key: TranslationKeys) => dict[key];
}

/**
 * Creates a plural-aware translator using Intl.PluralRules for en/hi/mr.
 *
 * @param language - Active UI language ('en', 'hi', or 'mr').
 * @returns Function `tPlural(key, count)` formatting singular/plural strings.
 */
export function createPluralTranslator(
  language: Language,
): (key: PluralKey, count: number) => string {
  const dict = DICTIONARIES[language];
  const rules = new Intl.PluralRules(language);

  return (key: PluralKey, count: number) => {
    const category = rules.select(count) === 'one' ? 'one' : 'other';
    const templateKey = `${key}_${category}` as TranslationKeys;
    return dict[templateKey].replace('{count}', String(count));
  };
}

export type Translator = (key: TranslationKeys) => string;
export type PluralTranslator = (key: PluralKey, count: number) => string;
export { en, hi, mr, type TranslationKeys };
