# Security Architecture & Hardening — Study Buddy

> Last updated: 2026-12-05

## 1. Authentication & Password Security

- **Password Storage:** Managed exclusively by Supabase Auth (`auth.users`); passwords are never stored in plaintext or logged and are hashed via bcrypt/Argon2.
- **Password Policy:** Minimum 8 characters enforced both client-side (`zod` in `src/routes/auth.tsx`) and server-side in Supabase Auth (`password_min_length = 8`).
- **OAuth:** Google Sign-In uses standard OAuth 2.0 Authorization Code flow with PKCE managed by Supabase Auth (`external_google_enabled = true`).
- **Open-Redirect Protection:** Post-auth redirects pass through `getSafeRedirect()` (`src/config/study.ts`), rejecting protocol-relative or external URLs.

## 2. Encryption Boundaries (Transit, At-Rest Cloud & Local, Honest E2EE Note)

- **In Transit:** All browser <-> Supabase & API traffic uses TLS 1.2/1.3 (`Strict-Transport-Security: max-age=31536000; includeSubDomains`).
- **Cloud At Rest:** Supabase PostgreSQL and Object Storage encrypt data at rest with AES-256.
- **Local Browser Cache At Rest:** Notes, flashcards, planner schedules, and offline sync queues stored in IndexedDB (`studybuddy-offline`) are encrypted client-side with **Web Crypto AES-256-GCM** using a non-extractable per-device key stored in `studybuddy-keystore` (`src/utils/crypto.ts`, `src/utils/offlineDb.ts`).
- **End-to-End Encryption Boundary:** Shared Classrooms, Study Group Chat, Courses, and AI Solver requests require server-side indexing, authorization, or inference, so cloud tables use strict Row-Level Security + TLS + AES-256 at rest rather than zero-knowledge E2EE.

## 3. PostgreSQL Row-Level Security (RLS)

- All **27 tables** in schema `public` have `rowsecurity = true`.
- Student directory tables (`profiles`, `user_subjects`, `struggles`, `user_badges`) require `auth.uid() IS NOT NULL` (`TO authenticated`) for `SELECT` (stopping unauthenticated scraping).
- Private operational tables (`background_jobs`, `rate_limit_buckets`, `security_events`, `discount_codes`) deny all anonymous/authenticated access and are readable/writable only by `service_role`.
- Room & Course tables scope reads/writes strictly to room membership or creator/admin roles.
- Storage buckets (`avatars` owner-folder write/delete; `study-uploads` private signed URLs) enforce owner prefix `auth.uid()`.

## 4. API Route Security (`src/server/security.ts`, `src/server/http.ts`)

- CSRF origin allowlist (`enforceOriginCsrf`) on all state-mutating requests.
- Distributed sliding-window rate limiting (`enforceRateLimit` -> `consume_rate_limit` SQL RPC with process-memory fallback).
- Prompt injection detection (`detectPromptInjection`) on AI inputs, plus plain-text sanitization (`sanitizePlainText`) and upload magic-byte verification (`hasValidMagicBytes`).
- Structured JSON security audit logs with automatic secret redaction (`authorization`, `password`, `token`, `service_role`, `apikey`, etc.).
