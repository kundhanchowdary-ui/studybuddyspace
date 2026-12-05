# System Architecture — Study Buddy (`studybuddyspace`)

> **Document Status:** Phase 3 — System Architecture Specification (Pre-Implementation Gate)  
> **Date:** December 2, 2026  
> **Approved Inputs:** [IDEA_VALIDATION.md](../01-project/IDEA_VALIDATION.md), [PRD.md](../01-project/PRD.md)  
> **Scope Rule:** Architecture and technical design only. No application code modified in this phase.

---

## Section 1 — System Architecture

### High-Level Architecture Diagram

```text
+---------------------------------------------------------------------------------------------------+
|                                         USER / CLIENT                                             |
|  Desktop Browser / Tablet Stylus / Mobile Web PWA                                                 |
|  - Service Worker (Workbox App Shell & Static Assets Cache)                                       |
|  - IndexedDB (Offline Notes Drafts, Flashcard Queue, Focus Outbox)                                |
+-------------------------------------------------+-------------------------------------------------+
                                                  |
                                      HTTPS / TLS 1.3 (HSTS)
                                                  |
                                                  v
+---------------------------------------------------------------------------------------------------+
|                              FRONTEND & EDGE SSR LAYER (Cloudflare Workers)                       |
|  TanStack Start + React 19 + TanStack Router + Tailwind CSS + shadcn/ui                           |
|  - Rich Notes Editor (TipTap + KaTeX)          - PDF Editor & Snip-to-Solve (pdfjs-dist/pdf-lib)  |
|  - Study Schedule Planner & Pomodoro Timer     - TanStack Query Cache + Zod Input Validation      |
+------------------------+------------------------+------------------------+------------------------+
                         |                        |                        |
       SSR / Server Fns  |    REST / Realtime /   |   Authenticated SSE    |   Signed URL Upload /
       & Security Headers|    Auth SDK (HTTPS)    |   POST (Bearer JWT)    |   Download (HTTPS)
                         v                        v                        v
+---------------------------------------------------------------------------------------------------+
|                                   API / BACKEND & AUTHENTICATION LAYER                            |
|  +----------------------------------+    +-----------------------------------------------------+  |
|  |   Supabase Auth & Session Store  |    |      Supabase API Gateway & Edge Functions          |  |
|  |  - Email/Password + Google OAuth |<-->|  - PostgREST Auto-API (RLS-Enforced CRUD & FTS)     |  |
|  |  - JWT Issuer (Access + Refresh) |    |  - Postgres RPCs (XP, TZ Streaks, Badges, SM-2)     |  |
|  |  - PKCE Flow & Password Reset    |    |  - Realtime WebSocket Server (Struggles/Notifs)     |  |
|  +----------------------------------+    |  - Edge Functions: account-export / account-delete   |  |
|                                          +---------------+----------------------+--------------+  |
+----------------------------------------------------------+----------------------+-----------------+
                                                           |                      |
                                             SQL + RLS     |                      | Server-Side
                                                           v                      | Secrets Only
+----------------------------------------+   +---------------------------------+  |
|           DATABASE LAYER               |   |          FILE STORAGE           |  |
|  Supabase Managed PostgreSQL 15+       |   |  Supabase Storage (Private S3)  |  |
|  - profiles, user_subjects             |   |  - /pdfs/{user_id}/{file_id}    |  |
|  - notes, note_shares, flashcards      |   |  - /note-assets/{user_id}/...   |  |
|  - pdf_documents, pdf_annotations      |   |  - /doubt-snips/{user_id}/...   |  |
|  - struggles, struggle_responses       |   +---------------------------------+  |
|  - focus_sessions, study_blocks, exams |                                        |
|  - user_badges, mistakes, notifications|                                        |
+----------------------------------------+                                        |
                                                                                  v
+---------------------------------------------------------------------------------------------------+
|                                        EXTERNAL SERVICES                                          |
|  +-----------------------------+   +-----------------------------+   +--------------------------+ |
|  |         AI / ML             |   |    Email / Notifications    |   |        Payments          | |
|  |  Puter.js (`puter.ai.chat`) |   |  Supabase Auth SMTP/Resend  |   |  None in v1 (Free Beta)  | |
|  |  Client User-Pays (0 API Key|   |  + In-App Realtime + WebPush|   |  (Deferred to v1.5/v2)   | |
|  +-----------------------------+   +-----------------------------+   +--------------------------+ |
|  Observability: Sentry (Errors) · PostHog (Product Funnels) · Cloudflare Web Analytics · Uptime   |
+---------------------------------------------------------------------------------------------------+
```

### Component Responsibilities

- **User / Client (Browser & PWA Shell):** Renders the responsive UI (`Desktop`, `Tablet Stylus`, `Mobile Web`). Runs the Workbox Service Worker for static shell caching and stores offline note drafts, flashcard review actions, and completed Pomodoro events in IndexedDB until connectivity resumes.
- **Frontend & Edge SSR (Cloudflare Workers + TanStack Start):** Serves SSR HTML for fast First/Largest Contentful Paint (`< 2.5s`) and SEO metadata on public routes (`/`, `/share/note/:slug`), manages client-side navigation via TanStack Router, validates forms with Zod, renders KaTeX math and interactive PDF canvases locally in-browser (`pdfjs-dist` + `pdf-lib`), and injects baseline HTTP security headers (CSP, HSTS).
- **Authentication & Session Store (Supabase Auth):** Issues signed JWT access tokens and refresh tokens for Email/Password and Google OAuth PKCE logins, manages password resets, and feeds `auth.uid()` directly into PostgreSQL Row-Level Security (RLS).
- **API / Backend Layer (PostgREST + Postgres RPCs + Supabase Edge Functions + Realtime):**
  - _PostgREST:_ Handles standard authenticated CRUD for Notes, Planner blocks, Flashcards, Mistakes, and PDF metadata, strictly gated by Postgres RLS.
  - _Postgres RPCs:_ Executes atomic server-side business logic (XP calculation, timezone-aware streak updates, badge unlocks, SM-2 scheduling, and full-text search).
  - _Supabase Realtime:_ Pushes live `/buddies` struggle signals, peer waves/hints, and in-app notifications over WebSockets.
  - _Supabase Edge Functions (Deno):_ Hosts trusted server logic requiring `service_role` access (`account-export`, `account-delete`). AI inference does **not** require a server proxy or API key because it runs client-side via **Puter.js**.
- **Database Layer (Supabase PostgreSQL 15+):** Single source of truth for relational academic data, `tsvector` full-text search indexes, and strict per-row ownership/sharing policies.
- **File Storage (Supabase Storage):** Stores user-uploaded PDFs (`<= 25 MB`), note images, and cropped doubt snips in private buckets accessed via short-lived signed URLs (never unguessable-but-public buckets for private study files).
- **External Services:**
  - _AI (`Puter.js` — `puter.ai.chat`):_ Multimodal text + image/PDF-snip Socratic tutoring executed directly from the browser under each student's own Puter session/quota (zero developer API keys, zero server AI bills).
  - _Email / Notifications:_ Supabase Auth + transactional SMTP (Resend post-scale) for verification/password reset; Supabase Realtime + optional Web Push for study nudges.
  - _Payments:_ Explicitly omitted in v1 (free validation cohort).

---

## Section 2 — Tech Stack (Finalized)

### Why We Chose Each Core Stack Layer (Decision Rationale _Before_ Selection)

Before locking the finalized stack, we evaluated alternatives against three constraints: **(1) small team velocity (1–2 engineers shipping a deep feature set in weeks), (2) near-zero idle cost during the 100–500 user beta, and (3) seamless handling of relational notes/PDFs + realtime peer feeds + streaming AI.**

1. **Frontend (`TanStack Start + React 19` vs. Next.js / SPA-only Vite):**
   - _Evaluated:_ Next.js (heavy Vercel lock-in/RSC complexity for heavy client canvas PDFs) vs. plain Vite SPA (poor SEO & slower cold LCP for shared `/share/note/:slug` pages).
   - _Why chosen:_ `TanStack Start` is already wired in the repo, supports Cloudflare Workers edge SSR for fast public shared-note pages, and pairs seamlessly with client-heavy TipTap/PDF canvas routes.
2. **Backend & Database (`Supabase PostgreSQL + Edge Functions` vs. Custom Node/Express + MongoDB vs. Firebase):**
   - _Evaluated:_ Custom Express/NestJS server + separate RDS (high boilerplate for auth, realtime, and storage) vs. Firebase Firestore (weak relational queries for `Subject → Chapter → Notes/PDFs/Flashcards` and no native SQL full-text search).
   - _Why chosen:_ PostgreSQL fits hierarchical/relational study data + `tsvector` search natively, RLS eliminates redundant CRUD authorization boilerplate, Realtime powers `/buddies` out of the box, and Deno Edge Functions handle privileged account export/delete cleanly.
3. **PDF Editing (`Client-side pdfjs-dist + pdf-lib` vs. Paid Commercial SDKs like PSPDFKit/Apryse or Server PDF Rendering):**
   - _Evaluated:_ Commercial PDF SDKs ($500–$2,000+/mo — fatal for beta unit economics) vs. server-side Python/Puppeteer rendering (high memory cost & slow latency).
   - _Why chosen:_ Rendering & cropping (`Snip-to-Solve`) via `pdfjs-dist` and exporting flattened edits via `pdf-lib` inside the user's browser keeps server PDF compute **$0** and response latency instantaneous.
4. **AI Model & Quota Model (`Puter.js User-Pays` vs. Server-Side `GEMINI_API_KEY` vs. Local WebLLM):**
   - _Evaluated:_ Server-side `GEMINI_API_KEY` (requires developer to store an API key, absorb token bills, and build rate-limiting) vs. Google OAuth per-user quota (blocked by Google: OAuth still bills the developer's GCP project) vs. WebLLM (1–4 GB model download too heavy for mobile).
   - _Why chosen:_ **Puter.js (`puter.ai.chat`)** lets every student run cloud AI (streaming + vision) directly from the browser under their own Puter session/quota—**requiring zero API keys on our server, zero API keys asked from users, and $0 developer AI spend.**

### Finalized Tech Stack Table

| Layer                       | Technology                                                                        | Version                                                                         | Justification                                                                                                                                                                                                                        |
| :-------------------------- | :-------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**                | React + TanStack Start + TanStack Router + TypeScript                             | React `19.2.0`, Start `1.167.14`, Router `1.168.0`, TS `5.8.3`                  | Type-safe routing & search params, edge SSR for SEO/shared notes, and full TypeScript safety across the multi-module workspace.                                                                                                      |
| **Styling / UI**            | Tailwind CSS + shadcn/ui (Radix Primitives) + Lucide + KaTeX                      | Tailwind `4.2.1`, `lucide-react` `0.575.0`, `katex` `0.16.45`                   | Accessible WCAG 2.1 AA Radix components, zero-runtime utility CSS, and fast STEM LaTeX equation rendering across Notes, Solver, and Flashcards.                                                                                      |
| **Rich Notes & PDF Engine** | TipTap (ProseMirror) + `react-markdown` + `pdfjs-dist` + `pdf-lib`                | TipTap `2.x`, `react-markdown` `10.1.0`, `pdfjs-dist` `4.x`, `pdf-lib` `1.17.x` | TipTap gives block/slash/LaTeX editing without Notion schema bloat; `pdfjs-dist` + `pdf-lib` power in-browser PDF annotation, page edits, Snip-to-Solve cropping, and flattened export at $0 server cost.                            |
| **State Management**        | TanStack Query + React Context + IndexedDB (`idb`) + Zod                          | `@tanstack/react-query` `5.83.0`, `idb` `8.x`, `zod` `3.24.2`                   | Separates server cache/optimistic mutations (TanStack Query) from auth context, offline durable storage (`idb`), and shared runtime schema validation (`zod`).                                                                       |
| **Backend / API**           | Supabase PostgREST + Postgres RPCs + Realtime + Supabase Edge Functions           | Deno `2.x` (Edge), PostgREST `12.x`                                             | Eliminates CRUD boilerplate via RLS-enforced PostgREST while isolating atomic XP/streak/SM-2 logic in SQL RPCs and secret-bearing AI/export workflows in Edge Functions.                                                             |
| **Database**                | Supabase PostgreSQL (with `tsvector` GIN FTS)                                     | PostgreSQL `15+` (`@supabase/supabase-js` `2.105.1`)                            | ACID relational integrity for nested academic entities, native full-text search (`< 200ms`), and row-level security enforced at the data layer.                                                                                      |
| **Authentication**          | Supabase Auth (Email/Password + Google OAuth PKCE)                                | `@supabase/supabase-js` `2.105.1`                                               | Battle-tested JWT issuance, Google OAuth, password recovery, and direct `auth.uid()` binding to Postgres RLS policies.                                                                                                               |
| **Caching**                 | TanStack Query (Client Memory) + Workbox Service Worker + Cloudflare Edge Cache   | `vite-plugin-pwa` `0.21.x`                                                      | Three-tier caching: Cloudflare caches static assets & public shared notes at the edge; Workbox caches PWA shell/notes offline; TanStack Query deduplicates API reads.                                                                |
| **File Storage**            | Supabase Storage (Private Buckets + Signed URLs)                                  | Supabase Managed S3                                                             | Integrated directly with Postgres RLS policies for `/pdfs`, `/note-assets`, and `/doubt-snips`, enforcing `25 MB` PDF / `6 MB` image limits and signed URL access.                                                                   |
| **Email / Notifications**   | Supabase Auth Email (Resend SMTP for prod) + Supabase Realtime + Web Push (VAPID) | Resend SMTP / Web Push API                                                      | Auth handles verification/reset emails cleanly; Realtime delivers instant in-app Buddy Waves & planner reminders; Web Push handles opt-in mobile web alerts.                                                                         |
| **Payments**                | **None in v1** _(Razorpay / Stripe planned for v1.5/v2)_                          | N/A (`v1`)                                                                      | Per approved PRD Non-Goals: validate D7/D30 retention and multi-pillar habit before introducing checkout complexity or paywalls.                                                                                                     |
| **AI / ML + Usage Caps**    | **Puter.js** (`puter.ai.chat` User-Pays client SDK)                               | Puter.js v2                                                                     | Zero server-side API keys and $0 developer AI cost. Each student gets their own isolated Puter quota directly in-browser (supports streaming & multimodal image/PDF snips, with optional Puter sign-in when guest quota is reached). |
| **Hosting (Frontend)**      | Cloudflare Workers (via `@cloudflare/vite-plugin` + Wrangler)                     | `@cloudflare/vite-plugin` `1.25.5`                                              | Already configured (`wrangler.jsonc`); runs TanStack Start SSR globally on the edge with sub-50ms TTFB and $0 beta tier.                                                                                                             |
| **Hosting (Backend)**       | Supabase Cloud                                                                    | Managed Cloud                                                                   | Unified hosting for Postgres, Auth, Storage, Realtime, and Edge Functions with zero infrastructure management.                                                                                                                       |
| **CI/CD**                   | GitHub Actions                                                                    | GitHub Actions                                                                  | Runs automated lint, `tsc --noEmit`, Vitest, Playwright, `vite build`, Supabase migrations, and Wrangler deployment gates.                                                                                                           |
| **Monitoring / Logging**    | Sentry + Cloudflare Web Analytics + PostHog + BetterStack                         | Sentry `8.x`, PostHog JS                                                        | Full observability across frontend/Edge errors (Sentry), web vitals & HTTP metrics (Cloudflare), product KPI funnels (PostHog), and uptime checks.                                                                                   |

---

## Section 3 — Project Structure

```text
studybuddyspace/
├── docs/
│   ├── 01-project/       # IDEA_VALIDATION.md, PRD.md, product roadmap, changelog
│   ├── 02-architecture/  # ARCHITECTURE.md (this file), database ERDs/RLS specs, API contracts, ADRs
│   ├── 03-design/        # Design system tokens, user flow diagrams, component specs
│   ├── 04-legal/         # Privacy Policy, Terms of Service, Cookie Notice, Minor Safety & DMCA/PDF disclaimers
│   ├── 05-security/      # Security policy, RLS & JWT permission matrix, rate-limiting & incident response plan
│   ├── 06-privacy/       # Data inventory, retention & deletion schedules, third-party vendor register
│   ├── 07-development/   # Local dev setup, coding standards, testing guide, CI/CD deployment runbook
│   └── 08-operations/    # Support playbook, launch checklist, backup/restore & disaster recovery procedures
├── src/
│   ├── components/       # UI primitives (components/ui/*), AppShell, Mascot, NoteEditor, PdfAnnotator, MiniTimer, PlannerBoard
│   ├── pages/            # Feature screen compositions imported cleanly by thin route wrappers in src/routes/
│   ├── routes/           # TanStack Router file-based routes (/, /auth, /onboarding, /dashboard, /notes, /pdfs, /planner, /solve, /buddies, /focus, /badges, /flashcards, /mistakes, /profile, /share/note/$slug)
│   ├── hooks/            # Custom hooks (usePomodoro, useOfflineSync, useNoteAutosave, usePdfAnnotations, useCommandSearch)
│   ├── utils/            # Pure helpers (SM-2 scheduler, KaTeX/DOMPurify sanitizers, PDF crop/export helpers, timezone streak math)
│   ├── services/         # Typed API layer calling Supabase/Edge Functions (notesService, pdfService, plannerService, solveService, buddiesService, focusService)
│   ├── types/            # Domain TypeScript interfaces, shared Zod validation schemas, and generated Supabase Database types
│   ├── config/           # App constants, subject/board lists, badge criteria, timer presets, AI/storage quota limits
│   ├── integrations/     # Supabase browser/SSR/auth-middleware clients (Lovable integration removed)
│   └── lib/              # AuthProvider context and Tailwind class helpers (cn)
├── supabase/
│   ├── config.toml       # Local Supabase CLI project & Edge Function configuration
│   ├── migrations/       # Versioned PostgreSQL schema, RLS policies, GIN indexes, and atomic RPC triggers
│   └── functions/        # Deno Edge Functions (account-export, account-delete)
├── tests/
│   ├── unit/             # Vitest unit tests (SM-2 math, timezone streak edge cases, Zod schemas, sanitizers)
│   ├── integration/      # Integration tests (Supabase RLS policies, service wrappers, Edge Function JWT & rate limits, IndexedDB queue)
│   └── e2e/              # Playwright E2E tests (Onboarding, Notes+Share, PDF Snip-to-Solve, Planner->Focus, Buddies Wave)
├── public/               # Static PWA manifest, icons, favicons, robots.txt
├── .env.example          # Committed template of required environment variables (no secrets)
├── .gitignore            # Excludes .env, node_modules, dist, .wrangler, build caches
├── package.json          # Dependencies and scripts (dev, build, lint, format, test)
├── vite.config.ts        # Standard Vite + TanStack Start + Tailwind + Cloudflare build plugins
└── wrangler.jsonc        # Cloudflare Workers deployment configuration
```

---

## Section 4 — Database Selection & Direction

- **Database type:** Relational SQL Database (ACID-compliant, strongly typed schema with row-level authorization).
- **Specific product:** **PostgreSQL 15+** via **Supabase Managed Postgres**.
- **Hosting:** **Supabase Cloud** (single primary region closest to core India/APAC beta cohort, e.g., `ap-south-1` Mumbai, reducing RTT for Indian Class 9–college students while remaining globally accessible behind Cloudflare).
- **Reasoning (Evaluated Before Choosing):**
  - _Why not NoSQL (MongoDB / Firestore)?_ Study Buddy's domain is deeply relational (`users → subjects → chapters → notes / pdfs / study_blocks / flashcards / mistakes / struggles`). NoSQL requires duplicating chapter/profile metadata across documents, lacks native multi-table transactional consistency for atomic XP + streak + badge updates, and lacks built-in SQL full-text search without paying for external search indexes (Algolia/Typesense).
  - _Why PostgreSQL:_ Supports foreign-key cascades (critical for GDPR/DPDP account deletion), atomic PL/pgSQL triggers/RPCs (`award_focus_xp`, badge evaluators), `tsvector` GIN full-text search (`< 200ms`) at zero extra cost, JSONB for flexible PDF annotation strokes (`pdf_annotations`), and native Row-Level Security (RLS) enforced at the engine level.
- **Backup strategy:**
  - **v1 Beta (Free Tier):** Automated daily schema & data dump via scheduled GitHub Action (`pg_dump` encrypted with GPG stored in private artifact/R2 bucket, 14-day retention) to supplement Supabase free-tier limitations.
  - **Production / Pro Tier:** Upgrade to Supabase Pro for automated daily snapshots + **Point-in-Time Recovery (PITR)** (transaction-log recovery down to seconds) + quarterly restore drills documented in `docs/08-operations/`.

---

## Section 5 — API Design Direction

- **API style:** **Hybrid Typed API**:
  1. **Supabase PostgREST (REST/JSON):** Standard CRUD & filtered listing for Notes, PDF metadata/annotations, Planner blocks, Flashcards, Mistakes, and Struggles (all guarded by RLS).
  2. **PostgreSQL RPCs (`/rest/v1/rpc/*`):** Atomic state transitions (`complete_focus_session`, `record_flashcard_review`, `fork_shared_note`, `search_workspace`).
  3. **Supabase Edge Functions (HTTPS REST):** Custom endpoints requiring `service_role` privileges (`POST /functions/v1/account-export`, `POST /functions/v1/account-delete`). _(AI doubt solving runs client-side via Puter.js with zero server API keys.)_
  4. **TanStack Start Server Functions:** SSR data fetching for public `/share/note/:slug` pages.
- **Auth method:** **JWT Bearer Token** (`Authorization: Bearer <supabase_access_token>`) validated by PostgREST/RLS (`auth.uid()`) and explicitly verified via `supabase.auth.getUser(token)` inside every Edge Function (replacing the prototype's unauthenticated anon-key call).
- **Versioning:**
  - Edge Functions: URL/header convention (`/functions/v1/<name>`, bumping to `/v2/` only on breaking payload changes).
  - Database/PostgREST: Backward-compatible additive SQL migrations (add nullable columns/views before deprecating old fields).
- **Error format:** Standardized JSON error envelope across all Edge Functions and client service wrappers:
  ```json
  {
    "error": {
      "code": "RATE_LIMIT_EXCEEDED",
      "message": "Daily AI doubt solver limit (10/10) reached. Try again tomorrow or ask Chapter Buddies.",
      "details": { "limit": 10, "resetAt": "2026-12-03T00:00:00Z" },
      "requestId": "req_01J..."
    }
  }
  ```
- **Rate limiting:**
  - **AI Doubt Solver (`/solve`):** Enforced per user directly by **Puter.js** (`User-Pays` quota per student session—no server-side AI rate-limit table or API key required).
  - **Struggle Signals & Responses (`/buddies`):** Max **10 new struggles/day** and **30 waves/hints/hour** per user (enforced via Postgres trigger/RLS rate check).
  - **Edge / Auth Protection:** Cloudflare WAF IP rate-limiting on `/auth` and `/share/*` endpoints (`60 req/min/IP` on auth routes).

---

## Section 6 — Authentication Architecture

- **Auth method:** **Supabase Auth** supporting:
  1. **Email + Password** (minimum 6+ chars recommended 8+ in hardened v1, email verification enabled).
  2. **Google OAuth 2.0 (PKCE flow)** via `supabase.auth.signInWithOAuth({ provider: "google" })`.
- **Session storage:**
  - Browser client stores short-lived JWT access token (1 hour expiry) and refresh token via Supabase Auth (`PKCE` + `autoRefreshToken: true`).
  - For SSR routes requiring user context, TanStack Start auth middleware validates Bearer JWT via `supabase.auth.getClaims(token)`/`getUser(token)` on the server; public shared notes (`/share/note/:slug`) require zero user session.
- **MFA strategy:**
  - **v1:** Single-factor (Email+Pass or Google OAuth with Google's own MFA). Optional TOTP 2FA available via Supabase MFA API in `/profile` security settings.
  - **Post-v1 / Admin:** Mandatory TOTP MFA for any internal moderation/admin roles.
- **Password reset flow:**
  1. User clicks `"Forgot password?"` on `/auth` → enters email.
  2. Supabase sends signed single-use PKCE recovery link redirecting to `/auth/reset-password`.
  3. User sets new password (validated via Zod) → all prior refresh tokens rotated/invalidated.
- **Age gate / COPPA & Minor Safety (Critical for Class 9–12 Target Users):**
  - Target users include Class 9–12 students (~14–18 years old).
  - **COPPA Compliance (`< 13`):** Onboarding / Sign-up includes a mandatory age-attestation gate (`"I confirm I am at least 13 years old"` — blocking `< 13` registrations from self-onboarding without verifiable parental consent).
  - **Minor Safety & Indian DPDP Act Alignment (13–17):**
    - No open/unmoderated private DM chat or live webcam streaming in v1.
    - Peer visibility in `/buddies` requires authentication (no unauthenticated scraping of minor profiles) and shows only `display_name`, `class_level`, `level`, and academic struggle—never email, phone, location, or school address.
    - 1-click **Report / Block** and privacy toggle (`"Hide me from Buddy Feed"`) available in `/profile`.

---

## Section 7 — Third-Party Integrations & Vendor Register

| Service                          | Purpose                                                                   | Data Shared                                                                                                        | Cost                                              | Auth                                                               | SLA                       | Alternatives                                                                                    |
| :------------------------------- | :------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------- | :------------------------------------------------ | :----------------------------------------------------------------- | :------------------------ | :---------------------------------------------------------------------------------------------- |
| **Supabase** _(Cloud)_           | PostgreSQL DB, Auth, Storage, Realtime, Edge Functions                    | User profile, academic metadata, notes, PDFs, struggle signals, auth emails                                        | **$0/mo** Free beta -> **$25/mo** Pro             | Project API keys (anon public + `service_role` server-only) & JWTs | **99.9%** (Pro)           | Neon + Clerk + Ably + R2 (higher integration overhead)                                          |
| **Cloudflare Workers**           | Edge SSR hosting, DNS, TLS, WAF/rate limiting, Web Analytics              | HTTP request metadata, SSR HTML responses                                                                          | **$0/mo** Free (100k req/day) -> **$5/mo** Paid   | Wrangler API token (CI-only)                                       | **99.99%**                | Vercel, Netlify, Fly.io                                                                         |
| **Puter.js**                     | Client-side User-Pays AI Doubt Solver (text + handwritten/PDF crop hints) | User question text & cropped problem image sent directly from browser under user's Puter session (no server proxy) | **$0/mo** to developer (User-Pays per-user quota) | User-scoped Puter session (zero developer API keys)                | Best-effort / Puter Cloud | Server-side Gemini API (requires API key + developer billing), Chrome Prompt API (desktop-only) |
| **Resend** _(via Supabase SMTP)_ | Reliable transactional auth emails (signup verify, password reset)        | Recipient email address, reset/verify links                                                                        | **$0/mo** Free (3,000 emails/mo)                  | SMTP / API key (Supabase server-only)                              | **99.9%**                 | Postmark, AWS SES                                                                               |
| **Sentry**                       | Client React & Edge Function crash/error tracking                         | Error stack traces, anonymized `user_id`, route URL (PII scrubbed)                                                 | **$0/mo** Developer tier (5k errors/mo)           | Public DSN (ingest) + Auth token (CI source maps)                  | **99.9%**                 | LogRocket, Highlight.io, GlitchTip                                                              |
| **PostHog**                      | Product funnel analytics (D7/D30 retention, sharing K-factor)             | Pseudonymous `user_id`, feature usage events (no note/PDF content)                                                 | **$0/mo** Free (1M events/mo)                     | Project API key                                                    | **99.9%**                 | Plausible, Mixpanel, Amplitude                                                                  |
| **GitHub Actions**               | CI/CD automated checks, builds, and deployments                           | Source code, CI build artifacts                                                                                    | **$0/mo** (2,000 mins/mo free)                    | GitHub OIDC / Encrypted Repo Secrets                               | **99.9%**                 | GitLab CI, Cloudflare Pages Git                                                                 |

---

## Section 8 — Security Architecture (Baseline)

- **HTTPS / HSTS:** Enforced end-to-end via Cloudflare (`Always Use HTTPS`, TLS 1.3 minimum) with `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`.
- **CORS policy:** Restrict Supabase Edge Functions (`account-export`, `account-delete`) from wildcard `*` in production to an explicit allowlist (`https://studybuddyspace.com`, `https://*.studybuddyspace.com`, and `http://localhost:5173` in dev).
- **CSRF protection:** API calls authenticate via explicit `Authorization: Bearer <jwt>` headers (not ambient cross-site cookies), preventing classic form-based CSRF; OAuth uses Supabase PKCE `state` parameter verification.
- **Input validation:**
  - Client & Edge Function payloads validated strictly with **Zod** (field lengths, MIME types, file sizes).
  - Rendered Markdown/TipTap/KaTeX content sanitized via **DOMPurify** / strict rehype schema (`allowDangerousHtml: false`) to prevent Stored XSS on shared notes (`/share/note/:slug`) and buddy feeds.
- **Row-Level Security (RLS):**
  - **Enabled on 100% of `public.*` tables** (no unguarded tables).
  - _Hardening required over prototype:_ Change `profiles` and `struggles` `SELECT` policies from `USING (true)` to `auth.role() = 'authenticated'` (plus explicit `is_public = true` policy only on `notes` with `share_slug` for `/share/note/:slug`).
  - Private `notes`, `pdf_documents`, `pdf_annotations`, `study_blocks`, `exams`, `flashcards`, `mistakes`, and `focus_sessions` strictly enforce `auth.uid() = user_id`.
- **Secrets (server-side only):**
  - `SUPABASE_SERVICE_ROLE_KEY`, SMTP keys, and Wrangler tokens stored **strictly** in Supabase Edge Secrets / Cloudflare Worker Secrets / GitHub Secrets. Zero AI API keys exist anywhere in the codebase or server environment.
  - Zero secrets prefixed with `VITE_` (only public `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` exist client-side).
- **Content Security Policy (CSP):** Served via Cloudflare Worker response headers:
  - `default-src 'self'`; `script-src 'self' https://js.puter.com`; `style-src 'self' 'unsafe-inline'` (required for KaTeX/Tailwind runtime styles or nonce-based post-v1); `img-src 'self' data: blob: https://*.supabase.co https://lh3.googleusercontent.com`; `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.puter.com https://*.puter.com https://*.sentry.io https://*.posthog.com`; `frame-ancestors 'none'`; `object-src 'none'`.
- **Request size limits:**
  - PDF uploads: **max `25 MB`** (`application/pdf` magic-byte & MIME check).
  - Doubt images / PDF snips / Note images: **max `6 MB`** (`image/png`, `image/jpeg`, `image/webp`).
  - JSON API bodies to Edge Functions: **max `8 MB`** (for base64 image payload) and **`2,000` characters** on prompt text.
- **Secure cookies:** Any SSR auth/preference cookies set by server handlers must use `HttpOnly; Secure; SameSite=Lax; Path=/`.

---

## Section 9 — Deployment Architecture

- **Environments:**
  1. **Local Development (`localhost:5173`):** Vite dev server + local `.env` pointing to dev Supabase project (or local `supabase start` Docker stack).
  2. **Preview / Staging (`pr-<num>.studybuddyspace.workers.dev`):** Ephemeral Cloudflare Worker preview deploys per PR connected to a staging Supabase project.
  3. **Production (`studybuddyspace.com`):** Cloudflare Workers production deployment connected to Production Supabase (`ap-south-1`).
- **CI/CD Stages (GitHub Actions):**
  1. **Quality Gate:** `npm ci` → `npm run lint` → `npx tsc --noEmit` → `prettier --check`.
  2. **Test Gate:** Vitest unit & integration suite (`tests/unit`, `tests/integration`) → build (`npm run build`) → Playwright E2E suite (`tests/e2e`) against preview server.
  3. **Database & Edge Deploy:** `supabase db push` (additive migrations) + `supabase functions deploy` on `main`.
  4. **Frontend Edge Deploy:** `wrangler deploy` to Cloudflare Workers + Sentry source-map upload.
  5. **Post-Deploy Verification:** Lighthouse CI budget check (`>= 90` Perf, `>= 95` A11y/SEO) + synthetic health check.
- **Rollback Strategy:**
  - **Frontend / Worker:** Instant 1-command rollback via `wrangler rollback` to the previous Cloudflare Worker version (`< 10 seconds`).
  - **Database:** Enforce **expand-and-contract** additive migrations so the previous Worker release remains compatible with the new schema; for catastrophic data issues, restore via Supabase PITR / encrypted daily snapshot.
- **Domain / DNS / SSL:**
  - Domain managed on Cloudflare DNS (proxied orange-cloud records) with **Full (Strict) SSL/TLS**, automatic edge certificates, HTTP/3 enabled, and apex → `www` or canonical redirect.
- **Monitoring:**
  - **Errors:** Sentry alerts to Slack/email on spike in 5xx or unhandled JS errors (`> 0.5%`).
  - **Performance & Uptime:** Cloudflare Web Analytics (LCP/INP/CLS real-user telemetry) + BetterStack 60-second external uptime ping on `/` and `/api/health`.
  - **AI Spend Guardrail:** **$0** developer AI spend (enforced structurally by Puter.js User-Pays client execution).

---

## Section 10 — Mobile-Specific & PWA Architecture

Because v1 ships as an **installable Mobile Web PWA** (with native iOS/Android Capacitor/React Native deferred until post-v1 validation), the mobile layer follows strict browser security and offline rules while preparing the future native boundary:

- **Secure local storage (Keystore/Keychain vs. Web Storage):**
  - _v1 PWA:_ **Never** store API secrets, raw passwords, or sensitive PII in `localStorage` or unencrypted IndexedDB. IndexedDB caches only the authenticated user's active note drafts, flashcard review queue, and Pomodoro timer timestamps—and **`signOut()` explicitly purges all user-scoped IndexedDB stores and Service Worker API caches** so shared/family devices do not leak data.
  - _Post-v1 Native:_ Store Supabase refresh tokens strictly in **iOS Keychain** (`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`) and **Android EncryptedSharedPreferences / Keystore**, never plain AsyncStorage.
- **Device permissions (Least Privilege):**
  - Request **Camera / Photo Library** only on explicit tap inside `/solve` (`"Add image"`) or `/notes` image insert—never on app launch.
  - Request **Web Push Notification** permission only after the user completes their first study session or enables a reminder in `/planner` / `/profile` (with graceful fallback if denied).
- **Push notifications:**
  - _v1 PWA:_ Opt-in **Web Push API (VAPID)** via Service Worker for scheduled study block reminders, daily streak-at-risk nudges, and Buddy Waves.
  - _Post-v1 Native:_ APNs (iOS) + FCM (Android) routed through a Supabase Edge Function dispatcher.
- **Offline storage / sync:**
  - **Workbox Service Worker** precaches app shell, CSS, KaTeX fonts, and `pdf.worker.js`.
  - **IndexedDB (`idb`)** maintains three offline stores: `cached_notes`, `cached_flashcards`, and `mutation_outbox` (note edits, flashcard ratings, completed Pomodoro timestamps).
  - On `window.addEventListener('online')`, `useOfflineSync` flushes `mutation_outbox` sequentially in FIFO order; note version mismatches (`server.updated_at > client_base_updated_at`) create a non-destructive `"(Offline Conflict Copy)"` note rather than silently overwriting work.
- **App signing keys:**
  - _v1 PWA:_ Not applicable (served via HTTPS TLS + Web App Manifest).
  - _Post-v1 Native:_ Play App Signing (Google-managed upload key in CI secrets) and Apple Distribution Certificate / Provisioning Profile stored in encrypted GitHub Actions secrets—never committed to repo.
- **Rooting / jailbreak assessment:**
  - _v1 PWA:_ Executes inside the browser's origin sandbox; rooting/jailbreaking cannot extract server secrets because `service_role` keys never leave Supabase Edge Functions, zero AI API keys exist in the system, and RLS prevents accessing other users' data even with a tampered client.
  - _Post-v1 Native:_ Add runtime integrity check warning (Play Integrity / DeviceCheck) if high-value paid tiers or proctored features are introduced later.
- **SDK Risk Register:**

| Library / SDK                                  | Usage                                  | Risk Level | Mitigation / Data Boundary                                                                                                                                                                   |
| :--------------------------------------------- | :------------------------------------- | :--------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`@supabase/supabase-js`**                    | Auth, Postgres CRUD, Realtime, Storage | Low        | Official OSS SDK; minimal telemetry; pin minor versions & run `npm audit` in CI.                                                                                                             |
| **`pdfjs-dist` + `pdf-lib`**                   | Client PDF rendering & editing         | Medium     | PDF parsing carries historical parser-exploit risk on malformed files; isolate `pdfjs-dist` inside a Web Worker sandbox, enforce strict CSP (`script-src 'self'`), and cap files at `25 MB`. |
| **TipTap + `rehype-katex` + `react-markdown`** | Rich note editor & math rendering      | Medium     | Risk of XSS via pasted HTML/Markdown; disable raw HTML (`allowDangerousHtml: false`), sanitize with DOMPurify, and restrict external image/iframe embeds.                                    |
| **Sentry & PostHog JS SDKs**                   | Error & funnel monitoring              | Low        | Disable session replay & keystroke recording in input/note editors (`maskAllText: true`) to protect student privacy & minor data (COPPA/DPDP).                                               |

---

## Architecture Gate Checklist

- [x] System architecture diagram and component responsibilities defined
- [x] Finalized tech stack selected with pre-selection trade-off justifications
- [x] `docs/01-08` and `src/`/`tests/` project structure mapped
- [x] Database selection, hosting, reasoning, and backup strategy documented
- [x] API style, JWT auth, error format, and per-user rate limits defined
- [x] Authentication, COPPA age gate (`>= 13`), and minor-safety architecture defined
- [x] Third-party vendor register completed
- [x] Baseline OWASP security controls (RLS, CSP, CORS, limits, secrets) specified
- [x] Deployment, CI/CD gates, rollback, and monitoring architecture defined
- [x] Mobile/PWA offline sync, storage purge, and SDK risk register completed

---

## Implemented Architecture Addendum (v1.1)

- **Server Layer (TanStack Start + Cloudflare Workers):** Implemented [http.ts](../../src/server/http.ts) and [security.ts](../../src/server/security.ts) with structured redacted JSON logs, `X-Request-Id`, Origin CSRF check, Postgres-backed distributed rate limiting (`consume_rate_limit`), strict `zod` payload validation, prompt-injection detection, and `HSTS` / `CSP` / `nosniff` / `DENY` headers across `/api/health`, `/api/pricing`, `/api/ai/solve`, `/api/focus`, `/api/uploads/sign`, `/api/mobile/device`, and `/api/jobs/process`.
- **100% Puter.js AI Architecture:** Removed server-side Gemini API key dependency; `/api/ai/solve` acts as a zero-cost usage-cap & prompt-injection guard (`check_and_increment_ai_usage`), while all inference (Doubt Solver, Note Summarizer, Flashcard Generator, Code Lab AI Review) executes via `window.puter.ai.chat`.
- **Collaborative Rooms, Group Chat, Courses & Code Notebooks Schema:** Added RLS-protected `study_rooms`, `study_room_members` (`hand_raised`), `room_messages` (realtime chat/doubts/announcements), `room_resources`, `room_works`, `room_work_progress`, `room_attendance`, `room_polls`, `room_poll_votes`, `courses`, `course_enrollments`, and `code_notebooks` with non-recursive `SECURITY DEFINER` membership checks and live `supabase_realtime` subscriptions.
- **In-Browser Code Execution Sandbox:** JavaScript cells run inside an isolated `Blob` Web Worker with a `3s` termination timeout; Python 3 cells execute locally in the browser via lazy-loaded Pyodide WebAssembly (`0` server RCE surface).
