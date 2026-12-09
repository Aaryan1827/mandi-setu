# ADR 003: Compile-Time Checked i18n and Native Intl Plurals

## Context

MandiSetu targets Maharashtrian farmers (Marathi default) alongside Hindi and English users, requiring strict key parity and accurate plural forms without heavy i18n runtime libraries.

## Decision

- Split translations into `src/i18n/en.ts`, `src/i18n/hi.ts`, and `src/i18n/mr.ts` typed against `TranslationDictionary = Record<TranslationKeys, string>` in `src/i18n/schema.ts` so missing keys fail `tsc -b` at compile time.
- Enforce parity and non-empty values in `src/i18n/translations.test.ts`.
- Use native `Intl.PluralRules` via `createPluralTranslator` (`tPlural(key, count)`) for `trips`, `quintals`, and `farmers` with zero external bundle cost.

## Consequences

- Zero runtime i18n dependencies and compile-time safety across all three languages.
