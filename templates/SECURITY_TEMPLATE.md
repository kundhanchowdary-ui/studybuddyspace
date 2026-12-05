# Comprehensive Security Hardening Report — Study Buddy (`studybuddyspace`)

> **Document Status:** Production Security Hardening Pass Complete (Verified December 5, 2026)  
> **Synthesized Using:** `agency-privacy-engineer`, `agency-data-privacy-officer`, `agency-backend-architect`, `agency-code-reviewer`  
> **Live Database Project:** `wbmomnsusxjxxfnogpja` (Supabase Managed PostgreSQL + Auth + Storage + Realtime)

---

## Executive Before / After Summary

| Security Control Domain           | Before Hardening                                                                                                                                             | After Hardening                                                                                                                                                                                                                                  | Verification Evidence                                                                               |
| :-------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| **Document HTTP Headers**         | Only `/api/*` returned security headers; SSR HTML pages lacked middleware CSP/HSTS/X-Frame                                                                   | Global TanStack Start middleware (`src/start.ts`) + Cloudflare `public/_headers` apply full headers across SSR pages, assets, and API routes                                                                                                     | Integration tests + `src/start.ts` + `public/_headers`                                              |
| **HTTPS & Cookie Prefixing**      | Client JS `document.cookie` wrote `sb_age_lock=1` without `HttpOnly`; `sidebar.tsx` lacked `SameSite`/`Secure`                                               | Server `buildHardenedCookie()` issues `__Host-` prefixed, `HttpOnly`, `SameSite`, `Secure` (HTTPS) cookies; non-localhost HTTP redirects 301 to HTTPS                                                                                            | `src/server/http.ts`, `src/routes/api.auth.csrf.ts`, `src/routes/api.auth.signup.ts`                |
| **CSRF & Payload DoS**            | Origin check only; no CSRF double-submit token; `/api/jobs/process` lacked body limit                                                                        | `/api/auth/csrf` mints 256-bit CSRF token; constant-time double-submit `X-CSRF-Token` verification + `256 KB` API cap in `src/start.ts` + route Zod byte caps                                                                                    | `src/server/security.ts`, `src/lib/csrf.ts`, tests                                                  |
| **Auth Rate Limit, Enum & Reset** | Client called Supabase GoTrue directly (only GoTrue global limits, 6-char min password, no HIBP check, no per-user cap)                                      | Server endpoints `/api/auth/login`, `/signup`, `/reset`, `/password` enforce per-IP + per-account limits, timing equalization, min 8-char complexity, **live HIBP k-anonymity**, 30m reset TTL, and global session revocation on password change | `src/routes/api.auth.*.ts`, Supabase Auth config patch                                              |
| **MFA & Concurrent Sessions**     | TOTP MFA unused; no concurrent session limit or idle timeout                                                                                                 | Authenticator TOTP 2FA enroll/challenge/verify in `/profile` & `/auth`; `requireAuth()` enforces AAL2 for admins & enrolled sensitive routes; max 5 concurrent FIFO sessions (`public.user_sessions`); 30-min client inactivity auto-lock        | `src/server/security.ts`, `src/lib/auth.tsx`, `supabase/migrations/20261205220000_*`                |
| **AI Prompt & Output Guard**      | `/solve` called `window.puter.ai.chat` directly bypassing `/api/ai/solve`; raw AI text unvalidated                                                           | `/solve` and `src/lib/ai.ts` gate every request through `/api/ai/solve` (injection detection + daily DB quota) and sanitize responses via `sanitizeAiOutput()`                                                                                   | `src/routes/solve.tsx`, `src/lib/ai.ts`, `src/utils/sanitize.ts`                                    |
| **DOM XSS & Code Sandbox**        | `chart.tsx` used `dangerouslySetInnerHTML`; `/code` ran JS in same-origin Blob Worker                                                                        | Removed `dangerouslySetInnerHTML` completely (`chart.tsx` uses validated CSS vars); `/code` executes JS in an **opaque null-origin `<iframe sandbox="allow-scripts">`**                                                                          | `src/components/ui/chart.tsx`, `src/routes/code.tsx`                                                |
| **File Upload Malware Scan**      | `api.jobs.process.ts` marked uploads `clean` blindly without inspecting bytes                                                                                | Shared binary scanner (`src/server/uploadScanner.ts`) verifies `%PDF-`/PNG/JPEG/WebP signatures and blocks active `/JavaScript`/`/Launch`/`<script>` payloads in `/api/uploads/verify` + job worker                                              | `src/server/uploadScanner.ts`, `src/routes/api.uploads.verify.ts`, `src/routes/api.jobs.process.ts` |
| **Database & Storage RLS**        | All tables had RLS, but 4 directory tables (`profiles`, `struggles`, `user_badges`, `user_subjects`) and `avatars` `storage.objects` allowed `public` SELECT | Migrations `20261205210000` & `20261205220000` tighten student tables & `storage.objects` `SELECT` to `TO authenticated`; added `security_alerts` + 90-day log cleanup RPC                                                                       | Supabase migrations applied remotely + verified via `pg_policies`                                   |

---

## Section 1 — Transport Security

- **HSTS (`Strict-Transport-Security`):** Configured across both API responses (`src/server/http.ts`) and SSR HTML/static responses (`src/start.ts`, `public/_headers`):
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- **HTTPS Everywhere & Upgrade Redirects:**
  - `src/start.ts` redirects non-localhost plain HTTP (`X-Forwarded-Proto: http`) requests via `301` to `https://`.
  - Document CSP emits `upgrade-insecure-requests` so subresources never downgrade to HTTP.
- **TLS Version:** Enforced by Cloudflare Edge & Supabase Cloud TLS termination (`TLS 1.2` minimum, `TLS 1.3` preferred).
- **Hardened Cookies & `__Host-` Prefixes:**
  - `buildHardenedCookie()` (`src/server/http.ts`) prefixes `__Host-` whenever `isHttpsRequest(request)` is true and enforces `Path=/; HttpOnly; Secure; SameSite=Strict|Lax`.
  - Server-minted CSRF cookie (`__Host-sb_csrf`, `SameSite=Strict; HttpOnly`) and COPPA age-lock cookie (`__Host-sb_age_lock`, `SameSite=Lax; HttpOnly`) replace insecure JS-accessible security cookies.
  - UI-only sidebar toggle (`src/components/ui/sidebar.tsx`) sets `; SameSite=Lax` (plus `; Secure` on HTTPS).

## Section 2 — Cross-Origin & Request Protections

- **Strict CORS Allowlist (`src/server/http.ts`):** Explicit origin matching via `getAllowedOrigins(request)` (`http://localhost:5173`, `http://127.0.0.1:5173`, configured `VITE_APP_URL`, request origin). Zero wildcard `*`. Explicit methods (`GET, POST, PUT, PATCH, DELETE, OPTIONS`) and explicit headers (`Authorization, Content-Type, X-Request-Id, X-CSRF-Token, X-App-Platform, X-App-Version`).
- **Directory Listing Disabled:**
  - Supabase Storage bucket `study-uploads` has `public = false` with zero public `SELECT` policies on `storage.objects`.
  - Migration `20261205220000` replaces public `SELECT` on `storage.objects` (`avatars`) with owner-scoped `TO authenticated`, eliminating anonymous object enumeration while public avatar asset URLs still resolve by direct key.
- **CSRF Protection:** `enforceOriginCsrf()` (`src/server/security.ts`) enforces strict `Origin`/`Referer` allowlisting plus constant-time (`constantTimeEqual`) double-submit validation (`__Host-sb_csrf` cookie matched against `X-CSRF-Token` header via `src/lib/csrf.ts`).
- **Request Size Limits:** `src/start.ts` rejects any `/api/*` request exceeding `262,144` bytes (`413 PAYLOAD_TOO_LARGE`) early, and `parseJsonBody()` enforces per-endpoint byte limits (`2 KB`–`32 KB`).
- **Referrer-Policy:** `strict-origin-when-cross-origin` on every response.

## Section 3 — Authentication & Session Hardening

- **Per-IP & Per-Account Rate Limiting:**
  - `POST /api/auth/login`: 15 req / 15 min per IP hash + 8 req / 15 min per email hash.
  - `POST /api/auth/signup`: 10 req / 15 min per IP hash + 5 req / hr per email hash.
  - `POST /api/auth/reset`: 5 req / 15 min per IP hash + 3 req / hr per email hash.
  - `POST /api/auth/password`: 5 req / 15 min per authenticated user ID.
  - All other `/api/*` routes (`/api/health`, `/api/ai/solve`, `/api/focus`, `/api/uploads/sign`, `/api/uploads/verify`, `/api/account/delete`, `/api/jobs/process`, `/api/mobile/device`, `/api/pricing`) enforce DB-backed sliding-window `consume_rate_limit` with memory fallback.
- **Anti-User-Enumeration:** Uniform error messages (`401 "Invalid email or password."`, `202` uniform responses on signup & reset) plus >= 180ms timing equalization on `/api/auth/login` and `/api/auth/reset`.
- **Reset Link TTL & Session Invalidation:**
  - Supabase Auth config patched live (`mailer_otp_exp = 1800` = 30-minute single-use recovery/OTP TTL, `refresh_token_rotation_enabled = true`, `security_refresh_token_reuse_interval = 10`).
  - Password updates via `POST /api/auth/password` immediately call `admin.auth.admin.signOut(token, "global")` and clear `public.user_sessions` rows, invalidating 100% of prior sessions.
- **Password Complexity & Breach Checking:** `validatePasswordStrength()` enforces `8–72` chars, upper, lower, digit, and symbol; `checkPasswordBreachedHibp()` queries HaveIBeenPwned k-anonymity API (5-character SHA-1 prefix only with `Add-Padding: true`) before signup and password changes.
- **MFA Enforcement:** TOTP Authenticator enrollment/verify UI added to `/profile` and challenge flow added to `/auth`; `requireAuth()` enforces `aal2` for `admin` accounts and for any MFA-enrolled user invoking `/api/account/delete`, `/api/auth/password`, or `/api/jobs/process`.
- **Session Idle Timeout & Concurrent Limits:**
  - 30-minute inactivity watcher in `src/lib/auth.tsx` clears IndexedDB caches/keys and signs out cleanly after 30 minutes idle.
  - `public.register_user_session()` tracks active sessions and evicts oldest beyond `5` concurrent sessions FIFO.

## Section 4 — Input & Output Protections

- **Sanitization & Encoding:** `sanitizePlainText()` (`src/utils/sanitize.ts`) and `sanitizeText()` (`src/server/http.ts`) normalize Unicode (`NFC`/`NFKC`), strip control/NUL bytes, and encode/strip HTML tags before persistence.
- **Allowlist Zod Validation:** All API routes parse payloads via strict `zod` schemas with explicit types, lengths, patterns, and enums (`parseJsonBody`).
- **Zero `dangerouslySetInnerHTML`:** Removed the sole occurrence from `src/components/ui/chart.tsx`; replaced with strict color-allowlist `<style>` text node. All Markdown renders through `react-markdown` (raw HTML tags escaped by default) + `sanitizeAiOutput()` stripping unsafe `javascript:`/`data:text/html` links and scripts.
- **Code Execution Isolation:** `/code` executes JavaScript inside an opaque null-origin `<iframe sandbox="allow-scripts">` (no `allow-same-origin`) with a strict iframe CSP and 3-second execution kill timer.

## Section 5 — File Upload Security

- **Strict Allowlists & Size Caps:**
  - Avatars (`avatars` bucket): `image/png`, `image/jpeg`, `image/webp` only, max `6 MB`.
  - Study uploads (`study-uploads` private bucket): `application/pdf`, `image/png`, `image/jpeg`, `image/webp` only, max `25 MB`.
  - Client filename characters sanitized (`/[^a-zA-Z0-9._-]/g` -> `_`), stored under `${userId}/${uuid}-${safeName}`.
- **Signed URLs & Post-Upload Malware/Signature Scanning:**
  - `POST /api/uploads/sign` creates private single-use signed upload URLs + `uploaded_files` (`scan_status = 'pending'`) + `background_jobs` entry.
  - `src/server/uploadScanner.ts` (`POST /api/uploads/verify` + `POST /api/jobs/process`) downloads private storage bytes, verifies binary magic headers (`%PDF-`, PNG, JPEG, WebP), rejects PDF `/JavaScript`, `/JS`, `/Launch`, `/RichMedia`, `<script>`, or polyglot HTML/PHP tags, deletes malicious files immediately, sets `scan_status = 'quarantined'`, and logs security alerts.

## Section 6 — Server-Side Secrets

- **Zero Secrets in Frontend / Git:** Client bundles receive only public `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (`VITE_*`). AI uses user-pays client Puter.js (`0` server AI keys).
- **Server-Only Runtime Secrets:** `SUPABASE_SERVICE_ROLE_KEY` is read exclusively in server files (`src/server/security.ts`, `src/integrations/supabase/client.server.ts`).
- **Git Protection:** `.env` is ignored via `.gitignore` and verified untracked (`git ls-files .env` empty); `.env.example` contains placeholder templates only. In production, runtime secrets belong in Cloudflare Worker Secrets / Supabase Edge Secrets.

## Section 7 — Database Security

- **Row-Level Security (`RLS`) Enabled on Every Table:** All **30 `public` tables** (all core/feature tables + `user_sessions` + `security_alerts` + `contact_inquiries`) have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` verified live on Supabase.
- **Privilege Escalation & Invite Guards:** `BEFORE INSERT/UPDATE` triggers (`guard_profile_sensitive_columns`, `guard_room_member_role_update`) stop authenticated PostgREST callers from mutating `profiles.role`, `xp`, `level`, streaks, or promoting themselves to room `admin`. Self-joining rooms without an invite code (`join_room_by_code` RPC) and cross-room poll voting are blocked at the DB policy level.
- **Least-Privilege Roles & Parameterized Queries:** All queries execute via typed Supabase PostgREST queries or parameterized `SECURITY DEFINER` PL/pgSQL RPCs with fixed `SET search_path = public` (zero dynamic SQL). Application clients run strictly under `anon` / `authenticated` JWT roles with zero `DROP`, `CREATE DATABASE`, or superuser privileges; internal operational functions (`consume_rate_limit`, `register_user_session`, `evaluate_security_alerts`, `purge_expired_security_events`) revoke `PUBLIC`/`anon`/`authenticated` execute and grant strictly to `service_role`.
- **At-Rest Encryption:** Managed Supabase PostgreSQL + Storage AES-256 encryption at rest, complemented by browser **Web Crypto AES-256-GCM** encryption for IndexedDB offline notes/flashcards/planner caches (`src/utils/crypto.ts`).

## Section 8 — Logging, Alerting & Retention

- **Centralized Security Events (`public.security_events` + `logStructured`):** Logs auth failures/successes, age blocks, CSRF/origin blocks, RBAC denials, MFA step-up requirements, rate-limit hits, prompt-injection attempts, quarantined uploads, password changes, and account deletions—always stamped with `requestId` and `ipHash`.
- **Log Redaction:** `REDACT_KEYS` in `src/server/http.ts` strips `password`, `authorization`, `cookie`, `token`, `secret`, `apikey`, `service_role`, `email`, `phone`, `otp`, and `totp` from all structured log payloads.
- **Automated Anomaly Alerts (`public.security_alerts` + `evaluate_security_alerts()`):** Triggers `high`/`critical` alerts on brute-force login bursts (`>= 10` in 15 min), mass password resets (`>= 5` in 10 min), privilege escalation attempts (`rbac_denied`), and malicious upload quarantines.
- **90-Day Retention Policy:** `public.purge_expired_security_events(90)` prunes aged audit events and stale rate-limit buckets cleanly while operational teams review `security_alerts` weekly.

## Section 9 — Security Headers Summary

Both SSR HTML/asset responses (`src/start.ts`, `public/_headers`) and JSON API endpoints (`src/server/http.ts`) enforce:

- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `Content-Security-Policy` (API: `default-src 'none'; frame-ancestors 'none'`; Document: restricted allowlist for Supabase, Puter.js, Pyodide CDN, `object-src 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`

## Section 10 — AI-Specific Security

- **System Prompt Isolation & Injection Guard:** System prompts are built server-side in `/api/ai/solve`; user input is sanitized and scanned with `detectPromptInjection()` before Puter.js execution.
- **Output Validation:** `sanitizeAiOutput()` strips `<script>`, `<iframe>`, `<form>`, `<object>`, `<embed>`, and `javascript:` / `data:text/html` links before rendering or saving to Notes/Flashcards.
- **Per-User AI Caps & Zero PII Transmission:** Enforced daily database quota (`check_and_increment_ai_usage` + `pricing_plans.daily_ai_limit`) plus 20 req/min rate limit. Because Puter.js runs under user-pays billing (`p_cost_microusd: 0`), server AI billing spikes are prevented; prompts send only academic subject + sanitized study question (zero email, phone, or profile PII).

---

## Section 11 — Security Verification Checklist

- [x] **HSTS enabled** (`max-age=31536000; includeSubDomains; preload` on SSR pages & API routes)
- [x] **CSRF tokens on all state-changing operations** (Origin/Referer check + double-submit `__Host-sb_csrf` / `X-CSRF-Token` constant-time check)
- [x] **CORS locked to specific origins** (`getAllowedOrigins()` allowlist, no `*`)
- [x] **Directory listing disabled** (`study-uploads` private, `storage.objects` SELECT scoped to authenticated owners)
- [x] **Request size limits on all endpoints** (`256 KB` global middleware + per-route `parseJsonBody` limits returning `413`)
- [x] **Rate limiting on all endpoints** (`enforceRateLimit` across all 13 API routes including `/api/health` and `/api/jobs/process`)
- [x] **Auth endpoints rate-limited per IP and per user** (`/api/auth/login`, `/api/auth/signup`, `/api/auth/reset`, `/api/auth/password`)
- [x] **User enumeration prevented** (uniform error/202 responses + timing equalization on auth routes)
- [x] **Reset links expire after use/TTL** (`mailer_otp_exp = 1800s` 30-min recovery TTL in Supabase Auth)
- [x] **Sessions reset on password change** (`/api/auth/password` calls `admin.auth.admin.signOut(..., 'global')` + purges `user_sessions`)
- [x] **Secure cookie flags set** (`__Host-` on HTTPS + `HttpOnly; SameSite; Secure; Path=/`)
- [x] **Input sanitization on all write paths** (`sanitizePlainText` / `sanitizeText` / Zod allowlists)
- [x] **Prompt injection blocked (AI features)** (`/api/ai/solve` gate wired across `/solve`, `/notes`, `/courses`, `/code` + `sanitizeAiOutput`)
- [x] **AI usage capped per user** (`check_and_increment_ai_usage` daily DB quota + 20/min rate limit)
- [x] **File type allow-list enforced** (PNG/JPEG/WebP/PDF MIME allowlist + bucket config + client & server magic-byte verification)
- [x] **Security/malware scanning on uploads** (`src/server/uploadScanner.ts` via `/api/uploads/verify` & `/api/jobs/process` quarantines invalid signatures & embedded PDF scripts; no third-party ClamAV daemon on edge runtime—byte/signature active-content inspection implemented)
- [x] **No secrets in frontend/git** (verified `git ls-files .env` empty, `.gitignore` protects `.env`, zero service keys in `VITE_*`)
- [x] **Row-level security on all user tables** (all 30 `public` tables verified `rowsecurity = true` + privilege-escalation triggers active)
- [x] **Database least-privilege user** (clients use `anon`/`authenticated` roles only; `service_role` isolated to server handlers; fixed `search_path` RPCs)
- [x] **Security events logged** (`public.security_events` + `public.security_alerts` with `requestId` and automatic redaction)
- [x] **All security headers present** (`HSTS`, `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`)
