/**
 * Compile-time i18n schema and plural key definitions.
 */
import type { en } from './en.js';

export type TranslationKeys = keyof typeof en;
export type TranslationDictionary = Record<TranslationKeys, string>;
export type PluralKey = 'trips' | 'quintals' | 'farmers';

export const PLURAL_BASES: readonly PluralKey[] = ['trips', 'quintals', 'farmers'];
