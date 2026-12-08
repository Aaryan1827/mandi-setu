# MandiSetu — Farmer Market Intelligence

MandiSetu helps farmers compare mandi prices and estimate net realization after transport, handling, and commission deductions, while strictly separating **Verified Market Data** from non-binding **AI Suggestions**.

## Requirement-to-Feature Mapping

| Requirement                                                                                                      | Status                               | Feature / Implementation                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Price explorer (`market`, `commodity`, `grade`, `unit`, `date`, `source`)                                        | Partial (data + table)               | `src/data/prices.json` (36 rows: Onion/Tomato/Soybean × 6 Maharashtra markets), `src/data/mandis.ts`, `src/components/MandiComparisonTable.tsx` |
| Price comparison by location / commodity / grade / quantity                                                      | Partial (commodity & quantity in UI) | `src/App.tsx`, `src/components/HarvestInputForm.tsx`                                                                                            |
| Net-realization (`price * qty - transport - handling - commission`, `trips = ceil(qty / truckCapacity)`, ranked) | Done                                 | `src/lib/netRealization.ts` (`computeNetRealization`, `rankByNetRealization`), `src/lib/realization.ts`                                         |
| Staleness warning (`> 3 days`)                                                                                   | Done (library + tests)               | `src/lib/stale.ts` (`getQuoteAgeDays`, `isQuoteStale`, `getStalenessWarning`)                                                                   |
| Gemini advice with Verified data vs AI suggestion separation                                                     | Done                                 | `api/advise.ts`, `src/lib/adviseClient.ts`, `src/components/AiAdvisorPanel.tsx`                                                                 |
| FPO collective selling                                                                                           | Missing                              | Planned                                                                                                                                         |
| Buyer discovery                                                                                                  | Missing                              | Planned                                                                                                                                         |
| Mock order tracker                                                                                               | Missing                              | Planned                                                                                                                                         |
| Languages: English + Hindi + Marathi                                                                             | Done                                 | `src/i18n/translations.ts` (`en`, `hi`, `mr`), `src/i18n/index.ts`, `src/components/Header.tsx`                                                 |

## Development & Verification

```bash
npm install
npm run lint
npm run format:check
npm run build
npm test
```

## Environment Variables

Copy `.env.example` to `.env` for local Vercel serverless testing. `GEMINI_API_KEY` is read only on the server in `api/advise.ts` and is never exposed to the client.
