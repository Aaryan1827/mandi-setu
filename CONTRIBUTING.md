# Contributing to MandiSetu

Thank you for helping improve MandiSetu for farmers!

## Local Setup

```bash
npm ci
cp .env.example .env   # Optional: add server keys for Vercel dev
npm run dev
```

## Available Scripts

- `npm run dev`: Start Vite dev server
- `npm run quality`: Run ESLint, `tsc -b`, Vitest coverage (`>=80%`), and `jscpd` duplication check
- `npm run format` / `npm run format:check`: Format or verify Prettier style
- `npm run test` / `npm run test:coverage`: Run unit, API, and `vitest-axe` tests
- `npm run build`: Type-check and build production bundle

## Folder Structure

- `src/types/`: Shared pure TypeScript types imported by both client and `api/`
- `src/config/`: Centralized constants (validation bounds, timeouts, defaults)
- `src/lib/`: Pure business math, validation, allowlist, state machines, and explainability
- `src/hooks/`: React hooks (`usePrices`, `useSellingRequests`, `useFirstRunGuide`, `useDebouncedValue`)
- `src/components/`: Small presentational and container UI components
- `src/i18n/`: Split dictionaries (`en.ts`, `hi.ts`, `mr.ts`) checked against `schema.ts`
- `api/`: Vercel ESM serverless endpoints (`advise.ts`, `prices.ts`, `_rateLimit.ts`)

## Coding Standards

- TypeScript strict mode (`noUnusedLocals`, `noUncheckedIndexedAccess`, zero `any`)
- Explicit `.js` extensions on all relative imports inside `api/` and shared `src/` modules
- ESLint complexity `<= 10`, max file lines `250`, max depth `3`, max params `4`, no magic numbers
- JSDoc on exported functions/hooks/components and a module header comment per file

## How to Add a Crop or Language

- **Add a crop**: Add an entry to `COMMODITIES` in `src/lib/commodities.ts` (with `id`, `agmarknetName`, localized `labels`, `emoji`/WebP image, and `voiceTerms`), add sample rows to `src/data/prices.json`, add crop label keys to `src/i18n/{en,hi,mr}.ts`, and run `npm run quality`.
- **Add a language**: Add the language code to `Language` in `src/types/index.ts`, create `src/i18n/<code>.ts` typed as `TranslationDictionary`, register it in `src/i18n/index.ts`, and extend `src/i18n/translations.test.ts` and `src/lib/voice.ts`.
