# Security Policy

## Threat Model Summary

MandiSetu handles agricultural market comparisons, optional farmer notes sent to an AI advisor, and live market feed requests. Key threats addressed:

- **Credential Exposure**: API keys (`GEMINI_API_KEY`, `DATA_GOV_API_KEY`, `AGMARKNET_RESOURCE_ID`) could leak if bundled in client code or committed to Git.
- **SSRF / Injection**: Untrusted query parameters or farmer notes could manipulate upstream API URLs, prompt payloads, or DOM rendering.
- **Abuse / Cost Exhaustion**: Unbounded requests or oversized payloads to `/api/advise` or `/api/prices`.
- **Clickjacking / XSS / Unwanted Sensor Access**: Embedded frames, inline script execution, or unauthorized microphone access.

## Implemented Controls

- **Server-Only Secrets**: All API keys are read exclusively in `api/advise.ts` and `api/prices.ts` via `process.env`. `.env*` files are gitignored; `.env.example` contains variable names/placeholders only.
- **Strict Input Validation & Allowlisting**: Shared validation (`src/lib/validation.ts`, `src/lib/validate.ts`, `src/lib/commodities.ts`) enforces types, numeric bounds, string lengths, control-character/angle-bracket stripping, and strict commodity allowlisting (`Onion`, `Tomato`, `Soybean`, `Maize`, `Cotton`) before constructing upstream requests.
- **API Hardening**: `POST`-only (`/api/advise`) and `GET`-only (`/api/prices`), `Content-Type: application/json` check (`415`), `32 KB` body limit (`413`), per-IP rate limiting (`429` + `Retry-After`), `AbortController` timeouts (`8s` / `4s`), and generic error responses without stack traces.
- **Browser Security Headers (`vercel.json`)**: `Content-Security-Policy` (`default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: microphone=(self), camera=(), geolocation=()`.
- **Privacy**: Zero personal data stored; voice recognition starts only on explicit user tap and never persists audio or transcripts.

## Reporting a Vulnerability

If you discover a security issue, please report it privately to the repository maintainer via GitHub Security Advisories or private email rather than opening a public issue with exploit details.
