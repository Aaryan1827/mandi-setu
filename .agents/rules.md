PROJECT: MANDISETU (farmer market intelligence). Stack: Vite + React + TypeScript + Tailwind, Vercel serverless functions (api/), Vitest.

QUALITY RULES (judged on 6 criteria):

1. CODE QUALITY: TS strict, small single-purpose modules (src/components, src/lib, src/data, src/i18n, api/), no duplicated logic, JSDoc on exports, ESLint + Prettier clean.
2. SECURITY: Gemini key only in server env (GEMINI_API_KEY), used only in /api, never in client or repo. Validate and sanitize inputs on client AND server. No dangerouslySetInnerHTML. Per-IP rate limit on /api. Security headers in vercel.json. .env.example only. No personal data stored.
3. EFFICIENCY: memoized calculations, lazy-loaded heavy screens, cached identical Gemini requests, debounced inputs, small bundle, no unused deps.
4. TESTING: Vitest for net-realization math, validation, i18n key parity, and the /api handler (mocked Gemini). npm test must pass.
5. ACCESSIBILITY: semantic HTML, labelled inputs, keyboard navigation, visible focus, skip link, aria-live for results, WCAG AA contrast, min 16px text, html lang updates with language, no color-only meaning, prefers-reduced-motion.
6. PROBLEM ALIGNMENT: every feature maps to the MANDISETU brief. Always separate "Verified data" (market, commodity, grade, unit, date, source) from "AI suggestion". Never present estimates or profits as guaranteed.

Keep responses and code concise.
