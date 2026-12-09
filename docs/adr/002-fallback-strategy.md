# ADR 002: Dual Fallback Strategy (Market Data and AI Advice)

## Context

Rural mobile networks and upstream APIs (`data.gov.in` Agmarknet and Google Gemini) can experience latency spikes, `429`/`503` overload, or missing credentials.

## Decision

1. **Market Data (`api/prices.ts` → `src/hooks/usePrices.ts`)**: Fetch Maharashtra Agmarknet prices with a 4s `AbortController` timeout, strict commodity allowlist, 30-min server TTL cache, and 5-min client TTL cache. On any failure or empty result, silently fall back to `src/data/prices.json` and clearly display `"Sample data"` / `"Offline sample data"`.
2. **Advisory (`api/advise.ts` → `src/lib/ruleAdvice.ts`)**: Try models in `GEMINI_MODELS` sequentially with an 8s timeout and a single 700ms retry on `429`/`503`. If all models fail, return HTTP 200 `{ source: "fallback", ... }` generated deterministically in `en`/`hi`/`mr` by `buildRuleAdvice`. Fallback responses are never cached on the client and always display `"Auto-generated summary (AI unavailable)"` with a `"Try AI again"` button.

## Consequences

- Farmers never hit a dead-end error screen during market hours while strictly separating verified data from AI suggestions and rule-based fallbacks.
