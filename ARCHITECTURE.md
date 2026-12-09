# MandiSetu Architecture

MandiSetu uses a lightweight React + Vite frontend paired with Vercel Node.js ESM serverless functions (`api/`). All core math and validation modules in `src/lib/` are pure TypeScript shared cleanly across client and server using explicit `.js` ESM relative imports.

## Request & Fallback Flow

```mermaid
flowchart TD
  U["Farmer Browser (Marathi-first React SPA)"] -->|"GET /api/prices?commodity=..."| P["api/prices.ts (Rate limit + Allowlist + 30m TTL cache)"]
  P -->|"4s timeout"| DG["data.gov.in Agmarknet API"]
  DG -->|"Valid Maharashtra rows"| P
  P -->|"200 Live rows"| U
  P -->|"Error / Empty / Timeout"| FB["Offline Fallback: src/data/prices.json"]
  FB --> U

  U -->|"Local math: netRealization.ts, pool.ts, stale.ts"| R["Ranked Mandi Cards & FPO Pool"]

  U -->|"Click 'Check AI advice' -> POST /api/advise"| A["api/advise.ts (Rate limit + Validation + 8s timeout)"]
  A -->|"Try GEMINI_MODELS[0], retry 700ms on 429/503"| G1["Primary Gemini Model"]
  G1 -->|"200 JSON"| A
  G1 -->|"Fail"| G2["Secondary Gemini Model"]
  G2 -->|"200 JSON"| A
  G2 -->|"All fail"| RA["src/lib/ruleAdvice.ts (Deterministic en/hi/mr fallback)"]
  RA -->|"200 source='fallback'"| A
  A --> U
```
