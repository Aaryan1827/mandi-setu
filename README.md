# MandiSetu — Farmer Market Intelligence

MandiSetu helps farmers compare mandi prices and estimate net realization after transport, handling, and commission deductions, while strictly separating **Verified Market Data** from non-binding **AI Suggestions**.

## Requirement-to-Feature Mapping

| Requirement                                                                 | Status           | Feature / Implementation                                                                                                                                                                                            |
| --------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Market Price Intelligence                                                   | Done             | `src/components/MandiResultCard.tsx`, `src/lib/netRealization.ts`, `src/lib/marketCatalog.ts` (ranked net realization, trips = `ceil(qty / truckCapacity)`, Marathi-first UI)                                       |
| Reliable data sources                                                       | Done             | `api/prices.ts` + `src/lib/commodities.ts` (shared allowlist for Onion, Tomato, Soybean, Maize, Cotton) + `src/lib/usePrices.ts` silent fallback to `src/data/prices.json` + `src/lib/stale.ts` (`>3 days` warning) |
| Price comparison by location / commodity / grade / quantity                 | Done             | `src/components/CropSelector.tsx`, `src/components/WeightStepper.tsx`, `src/components/Header.tsx` (village hub distances)                                                                                          |
| Net-realization (`price * qty - transport - handling - commission`, ranked) | Done             | `src/lib/netRealization.ts` (`computeNetRealization`, `rankByNetRealization`), `src/lib/realization.ts`                                                                                                             |
| Staleness warning (`> 3 days`)                                              | Done             | `src/lib/stale.ts`, `src/components/MandiResultCard.tsx`                                                                                                                                                            |
| Gemini advice with Verified data vs AI suggestion separation                | Done             | `api/advise.ts`, `src/lib/adviseClient.ts`, `src/components/AdviceSplitSection.tsx`                                                                                                                                 |
| FPO collective selling & Buyer discovery                                    | Done (sample UI) | `src/components/GroupPoolTab.tsx`, `src/data/community.ts`                                                                                                                                                          |
| Mock order tracker                                                          | Done (sample UI) | `src/components/MySalesTab.tsx`, `src/data/community.ts`                                                                                                                                                            |
| Languages: Marathi + Hindi + English (with `Intl.PluralRules`)              | Done             | `src/i18n/translations.ts` (`mr`, `hi`, `en`), `src/i18n/index.ts` (`createTranslator`, `createPluralTranslator`)                                                                                                   |

## Supported Crops

- **Onion** (`कांदा • Onion`)
- **Tomato** (`टोमॅटो • Tomato`)
- **Soybean** (`सोयाबीन • Soybean`)
- **Maize / Corn** (`मका • Corn`)
- **Cotton / Kapas** (`कापूस • Cotton`, priced per quintal)

## Data Sources and Limitations

- **Live feed (`/api/prices`)**: Fetches daily Maharashtra mandi arrivals from `data.gov.in` Agmarknet using server-only environment variables (`DATA_GOV_API_KEY` and `AGMARKNET_RESOURCE_ID`). Queries are strictly allowlisted via `src/lib/commodities.ts` (`Onion`, `Tomato`, `Soybean`, `Maize`, `Cotton`), cached in-memory for 30 minutes, and rate-limited per IP.
- **Offline fallback (`src/data/prices.json`)**: If live credentials are not configured, the upstream API times out (4s), or returns no valid rows, the client silently falls back to the bundled 36-row sample snapshot (`Offline sample data`).
- **Distance & Net Estimates**: Local distance calculations use representative hub distances (`Niphad`, `Pune`, `Satara`). Any live mandi without a local distance entry is marked `"distance unavailable"` and excluded from net ranking. All realization figures are estimates only and never guaranteed.

## Development & Verification

```bash
npm install
npm run lint
npm run format:check
npm run build
npm test
```

## Environment Variables

Copy `.env.example` to `.env` for local Vercel serverless testing:

- `GEMINI_API_KEY` and `GEMINI_MODELS` (comma-separated, e.g. `gemini-2.5-flash,gemini-2.5-flash-lite`) — used only in `api/advise.ts` with 8s timeout, 700ms retry on 429/503, and deterministic fallback (`src/lib/ruleAdvice.ts`).
- `DATA_GOV_API_KEY` and `AGMARKNET_RESOURCE_ID` — used only in `api/prices.ts`.
