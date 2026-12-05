# Security Architecture & Hardening — Study Buddy

> Last updated: 2026-12-05

## 1. Authentication & Password Security

- **Password Storage:** Managed exclusively by Supabase Auth (`auth.users`); passwords are never stored in plaintext or logged and are hashed via bcrypt/Argon2.
- **Password Policy & Breach Checking:** Minimum 8 characters with uppercase, lowercase, digit, and symbol enforced client-side (`validatePasswordStrength` in `src/utils/sanitize.ts`), server-side (`api.auth.signup.ts` & `api.auth.password.ts` + live **HaveIBeenPwned k-anonymity SHA-1 check**), and in Supabase Auth (`password_min_length = 8`, `mailer_otp_exp = 1800`, refresh token rotation enabled).
- **Two-Factor Authentication (TOTP MFA) & Session Lifecycle:** TOTP enrollment/challenge supported in `/profile` and `/auth`; `requireAuth()` enforces AAL2 for admins and MFA-enrolled accounts on sensitive mutations; `user_sessions` caps concurrent active sessions at `5` FIFO, and password updates revoke all existing sessions globally (`signOut(..., "global")`) alongside a 30-minute idle timeout.
- **OAuth:** Google Sign-In uses standard OAuth 2.0 Authorization Code flow with PKCE managed by Supabase Auth (`external_google_enabled = true`).
- **Open-Redirect Protection:** Post-auth redirects pass through `getSafeRedirect()` (`src/config/study.ts`), rejecting protocol-relative or external URLs.

## 2. Encryption Boundaries (Transit, At-Rest Cloud & Local, Honest E2EE Note)

- **In Transit:** All browser <-> Supabase & API traffic uses TLS 1.2/1.3 (`Strict-Transport-Security: max-age=31536000; includeSubDomains`).
- **Cloud At Rest:** Supabase PostgreSQL and Object Storage encrypt data at rest with AES-256.
- **Local Browser Cache At Rest:** Notes, flashcards, planner schedules, and offline sync queues stored in IndexedDB (`studybuddy-offline`) are encrypted client-side with **Web Crypto AES-256-GCM** using a non-extractable per-device key stored in `studybuddy-keystore` (`src/utils/crypto.ts`, `src/utils/offlineDb.ts`).
- **End-to-End Encryption Boundary:** Shared Classrooms, Study Group Chat, Courses, and AI Solver requests require server-side indexing, authorization, or inference, so cloud tables use strict Row-Level Security + TLS + AES-256 at rest rather than zero-knowledge E2EE.

## 3. PostgreSQL & Storage Row-Level Security (RLS)

- All **30 tables** in schema `public` have `rowsecurity = true`.
- Student directory tables (`profiles`, `user_subjects`, `struggles`, `user_badges`) require `auth.uid() IS NOT NULL` (`TO authenticated`) for `SELECT`.
- Privilege-escalation triggers (`guard_profile_sensitive_columns`, `guard_room_member_role_update`) prevent authenticated PostgREST callers from tampering with `profiles.role`/`xp`/`level`/`streak` or promoting `study_room_members.role` to admin; joining rooms requires `join_room_by_code` RPC, and `room_poll_votes` validates room membership.
- Private operational tables (`background_jobs`, `rate_limit_buckets`, `security_events`, `security_alerts`, `discount_codes`, `contact_inquiries`) deny direct public/authenticated table access and write strictly via `service_role`.
- Storage buckets (`avatars`, private `study-uploads`) restrict `storage.objects` listing (`SELECT`), writes, and deletes strictly to `TO authenticated` owners matching `auth.uid()`.

## 4. API Route Security (`src/server/security.ts`, `src/server/http.ts`)

- CSRF origin allowlist (`enforceOriginCsrf`) on all state-mutating requests.
- Distributed sliding-window rate limiting (`enforceRateLimit` -> `consume_rate_limit` SQL RPC with process-memory fallback).
- Prompt injection detection (`detectPromptInjection`) on AI inputs, plus plain-text sanitization (`sanitizePlainText`) and upload magic-byte verification (`hasValidMagicBytes`).
- Structured JSON security audit logs with automatic secret redaction (`authorization`, `password`, `token`, `service_role`, `apikey`, etc.).
