# MandiSetu — Farmer Market Intelligence

**Live App:** https://mandi-setu-tau.vercel.app/

MandiSetu helps smallholder farmers—starting with Maharashtra's onion, tomato, soybean, maize (corn), and cotton belts—compare nearby and regional mandis by **estimated net take-home realization** after deducting transport, handling, and mandi fees/commission, rather than looking at headline auction prices alone.

## Screenshots

- `[Screenshot placeholder: Mobile Marathi-first Mandi Rates & Net Take-Home Cards]`
- `[Screenshot placeholder: Verified Data vs AI Suggestion Dialog]`
- `[Screenshot placeholder: FPO Collective Truck Pool & Buyer Discovery]`

## Impact and Users

- **Who benefits**: Smallholder farmers (1–1000 quintals) and FPO coordinators in Maharashtra deciding between local and regional mandis.
- **How it helps**: Replaces guesswork on headline auction prices with transparent net take-home comparisons, freight-pooling math, plain-language ranking explanations (`Why this ranking?`), and Marathi voice support.
- **Limitations**: Live Agmarknet rates depend on `data.gov.in` availability; buyer matching and order tracking are session-only demo workflows; all estimates are non-guaranteed.

## Problem Statement & Target Users

Farmers often haul produce to a mandi based on word-of-mouth modal prices, only to lose margin to transport trips, handling charges, mandi fees, or stale quotes. MandiSetu is built for farmers and FPO coordinators on budget Android phones in bright sunlight (Marathi-first `मराठी`, Hindi `हिन्दी`, English `EN`, 56px touch targets, voice input/output).

## Requirement-to-Feature Mapping

| Requirement                                                                                                 | Status                           | Feature & File                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Market price intelligence                                                                                   | Live data + Demo fallback        | `api/prices.ts`, `src/hooks/usePrices.ts`, `src/data/prices.json`, `src/components/MandiResultCard.tsx` ("Data details" provenance)       |
| Price comparison by location / commodity / grade / quantity                                                 | Live data + Demo fallback        | `src/components/Header.tsx`, `src/components/CropSelector.tsx`, `src/components/WeightStepper.tsx`, `src/components/GradePillPopover.tsx` |
| Selling recommendations & explainability                                                                    | Live AI + Deterministic fallback | `api/advise.ts`, `src/lib/ruleAdvice.ts`, `src/lib/explainability.ts` ("Why this ranking?"), `src/components/AdviceDialog.tsx`            |
| Net realization estimation (`price*qty - transport - handling - commission`, `trips=ceil(qty/cap)`, ranked) | Implemented                      | `src/lib/netRealization.ts`, `src/lib/realization.ts`, `src/components/DataLegend.tsx` (Verified vs Estimated vs AI labels)               |
| Collective selling (FPO Truck Pool)                                                                         | Demo data                        | `src/lib/pool.ts`, `src/components/GroupPoolTab.tsx` (logs pool joins to selling activity)                                                |
| Buyer connectivity                                                                                          | Demo data                        | `src/lib/buyers.ts`, `src/data/community.ts`, `src/components/BuyerList.tsx` (crop/qty filter + Verified demo criteria)                   |
| Order tracking (end-to-end selling workflow)                                                                | Mock workflow                    | `src/lib/sellingRequests.ts`, `src/hooks/useSellingRequests.ts`, `src/components/MySalesTab.tsx` (5-stage timeline + activity log)        |
| Multilingual accessibility & low digital literacy                                                           | Implemented                      | `src/i18n/{en,hi,mr}.ts`, `src/components/FirstRunGuide.tsx`, `src/lib/voice.ts`, `src/components/VoiceMicFab.tsx`                        |

## Six Evaluation Criteria — Evidence

1. **Code Quality**: Strict TypeScript (`noUnusedLocals`, `noUncheckedIndexedAccess`), single-purpose modules in `src/components/`, `src/lib/`, `src/data/`, `src/i18n/`, `api/`, shared ESM `.js` relative import hygiene enforced by `api/esmImports.test.ts`, ESLint + Prettier clean.
2. **Security**: Server-only secrets (`GEMINI_API_KEY`, `DATA_GOV_API_KEY`, `AGMARKNET_RESOURCE_ID`), strict commodity allowlist (`src/lib/commodities.ts`), client & server input validation (`src/lib/validate.ts`, `src/lib/validation.ts`), `Content-Type` (`415`) & payload size (`413`) checks, per-IP rate limiter (`api/_rateLimit.ts`), CSP/HSTS/Permissions-Policy headers in `vercel.json`, `npm audit` clean.
3. **Efficiency**: Lazy-loaded non-default tabs (`GroupPoolTab`, `MySalesTab`), lazy-loaded `AdviceDialog` / `AdviceSplitSection` and `VoiceMicFab`, 30-min server cache + 5-min client TTL cache (`usePrices.ts`), sessionStorage + memory Gemini cache (`adviseClient.ts`), 150ms debounced inputs, self-hosted `@fontsource/mukta` subsets with `font-display: swap`, compressed local WebP images (`<8 KB` each).
4. **Testing**: Vitest unit, API, hook, and `vitest-axe` accessibility suites with `@vitest/coverage-v8` thresholds (`>= 80%` lines/functions/statements for `src/lib` and `api/`).
5. **Accessibility**: Dynamic `<html lang>`, skip link, semantic landmarks, single `<h1>`, `aria-live="polite"` status regions, 44–56px tap targets, WCAG AA contrast tokens (`src/index.css`), focus-trapped `role="dialog"` with `Esc` + focus return, `role="progressbar"` semantics, `prefers-reduced-motion` support, zero `vitest-axe` violations.
6. **Problem Alignment**: Strict visual & data separation between **Verified data** (`market`, `commodity`, `grade`, `unit`, `date`, `source`, `>3 days` stale warning via `src/lib/stale.ts`) and non-binding **AI suggestion** (`"Estimates only, not guaranteed."`).

## Architecture Overview

- **Client (`src/`)**: React 19 + TypeScript + Tailwind v4 SPA. Computes net realization locally (`netRealization.ts`, `pool.ts`) and renders Marathi-first cards.
- **Serverless (`api/`)**: Vercel Node ESM functions (`api/prices.ts`, `api/advise.ts`) sharing `api/_rateLimit.ts` and `src/lib/` pure modules.
- **Fallback Chains**:
  - Prices: `GET /api/prices` (data.gov.in Agmarknet, 4s timeout, 30-min cache) → silent fallback to `src/data/prices.json` (`Offline sample data`).
  - Advice: `POST /api/advise` (`GEMINI_MODELS` comma-separated chain, 8s timeout, 700ms retry on `429`/`503`) → `200` deterministic `buildRuleAdvice` (`src/lib/ruleAdvice.ts`).

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the request flow diagram and [SECURITY.md](./SECURITY.md) for security controls.

## Supported Crops

- **Onion** (`कांदा • Onion`)
- **Tomato** (`टोमॅटो • Tomato`)
- **Soybean** (`सोयाबीन • Soybean`)
- **Maize / Corn** (`मका • Corn`)
- **Cotton / Kapas** (`कापूस • Cotton`, priced per quintal)

## Assumptions

- Default transport cost (`₹2,500 / trip`), handling (`₹25 / quintal`), mandi fee/commission (`2%`), and truck capacity (`50 quintals`) are **editable starting estimates** that farmers can adjust inside the Logistics section to match their local carrier and mandi slip.
- Distance values use representative hub distances from `Niphad`, `Baramati (Pune)`, and `Karad (Satara)`; any live mandi missing from the local distance map is marked `"distance unavailable"` and excluded from net ranking.

## Data Sources and Limitations

- **Live Market Data**: `data.gov.in` Agmarknet Maharashtra feed (when configured). Quotes older than 3 days trigger a staleness warning (`src/lib/stale.ts`).
- **Offline Snapshot**: `src/data/prices.json` (48 sample rows across 6 Maharashtra markets and 5 crops).
- **Demo / Mock Sections**: FPO Truck Pool capacity (`6.5/10 qtl`), Buyer Discovery directory, and My Sales order tracker (`src/data/community.ts`) are demonstration workflows.
- **Estimates Only**: All net realization and savings figures are estimates, never guaranteed auction returns.

## Responsible-AI Notes

- Verified market data and AI suggestions are rendered in separate cards (`Verified data` vs `AI suggestion`).
- Fallback rule-based summaries are explicitly labeled `"Auto-generated summary (AI unavailable)"` and are never cached as AI output.
- No personal farmer data is collected or persisted; voice recognition starts only on user tap, requires confirmation before applying, and never stores audio or transcripts.

## Setup & Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

| Variable                | Scope                         | Description                                                                            |
| ----------------------- | ----------------------------- | -------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY`        | Server only (`api/advise.ts`) | Google Gemini API key                                                                  |
| `GEMINI_MODELS`         | Server only (`api/advise.ts`) | Comma-separated model fallback list (default `gemini-2.5-flash,gemini-2.5-flash-lite`) |
| `DATA_GOV_API_KEY`      | Server only (`api/prices.ts`) | `data.gov.in` API key for Agmarknet                                                    |
| `AGMARKNET_RESOURCE_ID` | Server only (`api/prices.ts`) | `data.gov.in` resource UUID for daily mandi prices                                     |

## Scripts

| Script                                    | Purpose                                           |
| ----------------------------------------- | ------------------------------------------------- |
| `npm run dev`                             | Start Vite development server                     |
| `npm run build`                           | Type-check (`tsc -b`) and build production bundle |
| `npm run typecheck`                       | Run TypeScript strict type-checking               |
| `npm run lint`                            | Run ESLint across all TypeScript/TSX files        |
| `npm run format` / `npm run format:check` | Format or verify Prettier style                   |
| `npm test`                                | Run Vitest unit, API, and accessibility tests     |
| `npm run test:coverage`                   | Run Vitest with V8 coverage thresholds (`>= 80%`) |

## Testing & Deployment on Vercel

```bash
npm ci
npm run lint
npm run format:check
npm run typecheck
npm run test:coverage
npm run build
```

1. Connect the repository to Vercel (`Framework Preset: Vite`).
2. Add `GEMINI_API_KEY`, `GEMINI_MODELS`, `DATA_GOV_API_KEY`, and `AGMARKNET_RESOURCE_ID` in Vercel Project Settings → Environment Variables.
3. Deploy `main`; `vercel.json` applies CSP, HSTS, `Permissions-Policy`, and frame/MIME security headers automatically.

## Future Work

- Live verified buyer KYC onboarding and direct procurement bids
- SMS / WhatsApp daily rate & threshold alerts
- Expanded crop and district coverage with live road-distance lookup
- Real FPO ERP / e-NAM weighbridge and settlement integration
