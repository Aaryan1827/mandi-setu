/**
 * Locale-aware translator and Intl.PluralRules factories for en/hi/mr.
 */
import type { Language } from '../types/index.js';
import { en } from './en.js';
import { hi } from './hi.js';
import { mr } from './mr.js';
import type { PluralKey, TranslationDictionary, TranslationKeys } from './schema.js';

const DICTIONARIES: Record<Language, TranslationDictionary> = { en, hi, mr };

/** Creates a typed translator `t(key)` for the given language. */
export function createTranslator(language: Language): (key: TranslationKeys) => string {
  const dict = DICTIONARIES[language];
  return (key: TranslationKeys) => dict[key];
}

/** Creates a plural-aware translator `tPlural(key, count)` using `Intl.PluralRules`. */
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
export type { PluralKey, TranslationKeys };
