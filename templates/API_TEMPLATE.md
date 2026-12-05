# API Design Specification — Study Buddy (`studybuddyspace`)

> **Document Status:** Phase 6 — Complete API Design & Security Contract (Pre-Backend Implementation Gate)  
> **Date:** December 4, 2026  
> **Approved Inputs:** [PRD.md](../docs/01-project/PRD.md), [ARCHITECTURE.md](../docs/02-architecture/ARCHITECTURE.md), [DATABASE_TEMPLATE.md](./DATABASE_TEMPLATE.md)  
> **Scope Rule:** Endpoints, schemas, auth, validation, rate limiting, security headers, and file uploads only. **AI endpoints are intentionally omitted** because Study Buddy uses client-side **Puter.js (`puter.ai.chat`)** with zero server AI API keys. No backend code modified in this phase.

---

## Section 1 — API Style & Conventions

- **API Style:** **RESTful JSON API** (`/api/v1/*` facade over TanStack Start Server Functions, Supabase PostgREST, Postgres RPCs, and Supabase Edge Functions).
- **Base URL Pattern:** `https://studybuddyspace.com/api/v1` (local dev: `http://localhost:5173/api/v1`).
- **Content Type:** `application/json` (strictly enforced on all JSON request/response bodies).
- **Character Encoding:** `UTF-8`.
- **Versioning Strategy:** **URL Path Versioning (`/api/v1/`)**. Additive fields/endpoints are backward-compatible within `v1`; breaking contract changes increment to `/api/v2/` with a documented deprecation window.
- **Date Format:** **ISO 8601 UTC** (`YYYY-MM-DDTHH:mm:ss.sssZ`, e.g., `2026-12-04T06:20:00.000Z`).
- **ID Format:** **UUID v4** (`gen_random_uuid()`, e.g., `550e8400-e29b-41d4-a716-446655440000`) to prevent sequential IDOR enumeration and support offline client ID generation.

---

## Section 2 — Authentication & Authorization

- **Auth Method:** **JWT Access Token + Rotating Refresh Token** issued by Supabase Auth (Email/Password + Google OAuth 2.0 PKCE flow).
- **How Auth Is Passed:** `Authorization: Bearer <access_token>` HTTP header on all protected `/api/v1/*` endpoints.
- **Public vs. Authenticated Endpoints:**
  - **Public (`anon`):** `GET /api/v1/health`, `GET /api/v1/version`, `POST /api/v1/auth/*` (signup, login, password reset), `GET /api/v1/share/notes/:slug`.
  - **Authenticated (`student`, `moderator`, `admin`):** All workspace endpoints (`/users/*`, `/notes/*`, `/pdfs/*`, `/planner/*`, `/buddies/*`, `/focus/*`, `/flashcards/*`, `/mistakes/*`, `/badges/*`, `/notifications/*`).
- **RBAC Roles & Access Matrix:**

| Role            | Description                              | Allowed Endpoints                                                                                                                            |
| :-------------- | :--------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| **`anon`**      | Unauthenticated visitor                  | Health/Version, Auth endpoints, Public shared note read (`GET /share/notes/:slug`)                                                           |
| **`student`**   | Standard authenticated learner (default) | All own-resource CRUD (Notes, PDFs, Planner, Focus, Flashcards, Mistakes, Profile), authenticated Buddy Feed & Wave/Hints, Fork shared notes |
| **`moderator`** | Trusted community safety reviewer        | All `student` permissions + `GET/PATCH /admin/moderation/reports` (hide/restore flagged struggles)                                           |
| **`admin`**     | System administrator                     | All `moderator` permissions + `GET /admin/users`, `GET /admin/audit-logs`                                                                    |

- **Token Expiration & Rotation:**
  - **Access Token (JWT):** Short-lived **1 hour (`3600s`)** expiry.
  - **Refresh Token:** **30-day** sliding expiry with **automatic single-use rotation** on refresh (reuse of a revoked refresh token invalidates the entire token family).

---

## Section 3 — Endpoints

### 3.1 Auth & Health Endpoints

| Method & Path                                    | Description                                                   | Auth & Roles         | Headers & Query                  | Request Body (JSON)                                                                        | Success Response (`Code`)                                                     | Error Codes & Rate Limit                             |
| :----------------------------------------------- | :------------------------------------------------------------ | :------------------- | :------------------------------- | :----------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------- | :--------------------------------------------------- |
| **`POST`** `/api/v1/auth/signup`                 | Register student account (requires COPPA `>= 13` attestation) | **No** (`anon`)      | `Content-Type: application/json` | `{"email":"a@b.com","password":"********","displayName":"Aarav","ageAttested13Plus":true}` | `201`: `{"data":{"userId":"uuid","emailVerified":false}}`                     | `400`, `409`, `422`, `429` · **5 req/15m per IP**    |
| **`POST`** `/api/v1/auth/login`                  | Sign in with email & password                                 | **No** (`anon`)      | `Content-Type: application/json` | `{"email":"a@b.com","password":"********"}`                                                | `200`: `{"data":{"accessToken":"jwt","refreshToken":"tok","expiresIn":3600}}` | `400`, `401`, `429` · **10 req/15m per IP**          |
| **`POST`** `/api/v1/auth/logout`                 | Revoke current refresh token session                          | **Yes** (`student+`) | `Authorization: Bearer <jwt>`    | `{}`                                                                                       | `204`: _(Empty body)_                                                         | `401`, `429` · **30 req/min per user**               |
| **`POST`** `/api/v1/auth/password-reset/request` | Send password recovery email                                  | **No** (`anon`)      | `Content-Type: application/json` | `{"email":"a@b.com"}`                                                                      | `202`: `{"data":{"message":"If an account exists, a reset link was sent."}}`  | `400`, `429` · **3 req/15m per IP**                  |
| **`POST`** `/api/v1/auth/password-reset/confirm` | Set new password using recovery token                         | **No** (`anon`)      | `Content-Type: application/json` | `{"token":"pkce_tok","newPassword":"********"}`                                            | `200`: `{"data":{"updated":true}}`                                            | `400`, `401`, `422`, `429` · **5 req/15m per IP**    |
| **`POST`** `/api/v1/auth/mfa/enroll`             | Enroll optional TOTP MFA factor                               | **Yes** (`student+`) | `Authorization: Bearer <jwt>`    | `{}`                                                                                       | `201`: `{"data":{"factorId":"uuid","qrCodeUri":"otpauth://..."}}`             | `401`, `429` · **5 req/hour per user**               |
| **`POST`** `/api/v1/auth/mfa/verify`             | Verify TOTP code to activate/challenge MFA                    | **Yes** (`student+`) | `Authorization: Bearer <jwt>`    | `{"factorId":"uuid","code":"123456"}`                                                      | `200`: `{"data":{"verified":true}}`                                           | `400`, `401`, `422`, `429` · **10 req/15m per user** |
| **`GET`** `/api/v1/health`                       | Liveness & DB connectivity check                              | **No** (`anon`)      | None                             | None                                                                                       | `200`: `{"status":"ok","db":"connected","timestamp":"..."}`                   | `503` · **120 req/min per IP**                       |
| **`GET`** `/api/v1/version`                      | Deployed app & API version                                    | **No** (`anon`)      | None                             | None                                                                                       | `200`: `{"version":"1.0.0","api":"v1"}`                                       | `120 req/min per IP\*\*                              |

### 3.2 Users, Profile & Admin Endpoints

| Method & Path                        | Description                                                 | Auth & Roles         | Headers & Query                        | Request Body (JSON)                                                           | Success Response (`Code`)                                                                 | Error Codes & Rate Limit                             |
| :----------------------------------- | :---------------------------------------------------------- | :------------------- | :------------------------------------- | :---------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| **`GET`** `/api/v1/users/me`         | Fetch own profile, XP, streak & subjects                    | **Yes** (`student+`) | `Authorization: Bearer <jwt>`          | None                                                                          | `200`: `{"data":{"id":"uuid","displayName":"Aarav","xp":350,"level":4,"subjects":[...]}}` | `401`, `404`, `429` · **60 req/min per user**        |
| **`PATCH`** `/api/v1/users/me`       | Update profile, subjects, timezone, privacy, or theme prefs | **Yes** (`student+`) | `Authorization: Bearer <jwt>`          | `{"displayName":"Aarav S.","timezone":"Asia/Kolkata","showInBuddyFeed":true}` | `200`: `{"data":{"id":"uuid","updatedAt":"..."}}`                                         | `400`, `401`, `422`, `429` · **20 req/min per user** |
| **`POST`** `/api/v1/users/me/export` | Export all user notes, flashcards & planner data            | **Yes** (`student+`) | `Authorization: Bearer <jwt>`          | `{}`                                                                          | `200`: `{"data":{"downloadUrl":"https://...signed","expiresIn":300}}`                     | `401`, `429` · **3 req/hour per user**               |
| **`DELETE`** `/api/v1/users/me`      | Permanently delete account & cascade all data/files         | **Yes** (`student+`) | `Authorization: Bearer <jwt>`          | `{"confirmText":"DELETE"}`                                                    | `204`: _(Empty body)_                                                                     | `400`, `401`, `422`, `429` · **2 req/hour per user** |
| **`GET`** `/api/v1/admin/users`      | Paginated user directory for support/admin                  | **Yes** (`admin`)    | `Authorization`, `?page=1&limit=20&q=` | None                                                                          | `200`: `{"data":[...],"page":1,"limit":20,"total":142,"hasMore":true}`                    | `401`, `403`, `429` · **30 req/min per user**        |

### 3.3 Core Feature Endpoints (Notes, PDFs, Planner, Buddies, Focus, Flashcards, Badges)

| Method & Path                                        | Description                                                 | Auth & Roles               | Query / Headers                         | Request Body (JSON)                                                                                                      | Success Response (`Code`)                                                                | Error Codes & Rate Limit                                     |
| :--------------------------------------------------- | :---------------------------------------------------------- | :------------------------- | :-------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- | :----------------------------------------------------------- |
| **`GET`** `/api/v1/notes`                            | List or full-text search user's notes                       | **Yes** (`student+`)       | `?subject=&chapter=&q=&page=1&limit=20` | None                                                                                                                     | `200`: `{"data":[...],"page":1,"limit":20,"total":12,"hasMore":false}`                   | `401`, `429` · **60 req/min per user**                       |
| **`POST`** `/api/v1/notes`                           | Create a new chapter note                                   | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | `{"subject":"Physics","chapter":"Optics","title":"Lens Formula","contentMd":"...","tags":["formula"]}`                   | `201`: `{"data":{"id":"uuid","shareSlug":null,"createdAt":"..."}}`                       | `400`, `401`, `422`, `429` · **30 req/min per user**         |
| **`PATCH`** `/api/v1/notes/:id`                      | Update note content, tags, or public share toggle           | **Yes** (`student+` owner) | `Authorization: Bearer <jwt>`           | `{"contentMd":"...","isPublic":true}`                                                                                    | `200`: `{"data":{"id":"uuid","shareSlug":"ab12cd34","updatedAt":"..."}}`                 | `401`, `403`, `404`, `422`, `429` · **60 req/min per user**  |
| **`DELETE`** `/api/v1/notes/:id`                     | Soft-delete note (30-day trash)                             | **Yes** (`student+` owner) | `Authorization: Bearer <jwt>`           | None                                                                                                                     | `204`: _(Empty body)_                                                                    | `401`, `403`, `404`, `429` · **30 req/min per user**         |
| **`GET`** `/api/v1/share/notes/:slug`                | Public read-only view of shared note                        | **No** (`anon`)            | None                                    | None                                                                                                                     | `200`: `{"data":{"title":"...","subject":"...","contentMd":"...","authorName":"Aarav"}}` | `404`, `429` · **60 req/min per IP**                         |
| **`POST`** `/api/v1/share/notes/:slug/fork`          | Copy a public note into own workspace                       | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | `{"targetSubject":"Physics"}`                                                                                            | `201`: `{"data":{"noteId":"uuid"}}`                                                      | `401`, `404`, `429` · **20 req/min per user**                |
| **`POST`** `/api/v1/pdfs/upload-url`                 | Request pre-signed direct upload URL (`<= 25 MB`)           | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | `{"fileName":"pyq.pdf","contentType":"application/pdf","sizeBytes":4200000}`                                             | `200`: `{"data":{"uploadUrl":"https://...","storagePath":"pdfs/uid/fid.pdf"}}`           | `400`, `401`, `413`, `422`, `429` · **10 req/hour per user** |
| **`POST`** `/api/v1/pdfs`                            | Register uploaded PDF metadata                              | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | `{"subject":"Maths","chapter":"Calculus","title":"PYQ 2025","storagePath":"...","fileSizeBytes":4200000,"pageCount":12}` | `201`: `{"data":{"id":"uuid"}}`                                                          | `400`, `401`, `422`, `429` · **10 req/hour per user**        |
| **`PUT`** `/api/v1/pdfs/:id/annotations`             | Save per-page PDF highlights, ink strokes & text notes      | **Yes** (`student+` owner) | `Authorization: Bearer <jwt>`           | `{"pageNumber":3,"annotationType":"highlight","color":"#facc15","payload":{...}}`                                        | `200`: `{"data":{"id":"uuid","updatedAt":"..."}}`                                        | `401`, `403`, `404`, `422`, `429` · **120 req/min per user** |
| **`GET`** `/api/v1/planner/blocks`                   | List scheduled study blocks & exams                         | **Yes** (`student+`)       | `?from=ISO&to=ISO&status=`              | None                                                                                                                     | `200`: `{"data":{"blocks":[...],"exams":[...]}}`                                         | `401`, `429` · **60 req/min per user**                       |
| **`POST`** `/api/v1/planner/blocks`                  | Create a scheduled study block                              | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | `{"subject":"Chemistry","chapter":"Alkynes","title":"Solve 20 PYQs","scheduledStart":"...","durationMinutes":25}`        | `201`: `{"data":{"id":"uuid"}}`                                                          | `400`, `401`, `422`, `429` · **30 req/min per user**         |
| **`GET`** `/api/v1/buddies/struggles`                | List active chapter struggle signals                        | **Yes** (`student+`)       | `?subject=&chapter=&page=1&limit=20`    | None                                                                                                                     | `200`: `{"data":[...],"page":1,"limit":20,"total":8,"hasMore":false}`                    | `401`, `429` · **60 req/min per user**                       |
| **`POST`** `/api/v1/buddies/struggles`               | Broadcast a new chapter struggle signal                     | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | `{"subject":"Physics","chapter":"Optics","message":"Stuck on lens maker formula"}`                                       | `201`: `{"data":{"id":"uuid"}}`                                                          | `400`, `401`, `422`, `429` · **10 req/day per user**         |
| **`POST`** `/api/v1/buddies/struggles/:id/responses` | Send a `wave` or structured `hint` reply                    | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | `{"responseType":"hint","hintText":"Try 1/f = (n-1)(1/R1 - 1/R2)"}`                                                      | `201`: `{"data":{"id":"uuid"}}`                                                          | `400`, `401`, `404`, `422`, `429` · **30 req/hour per user** |
| **`POST`** `/api/v1/focus/sessions`                  | Complete Pomodoro sprint (server awards XP, streak, badges) | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | `{"subject":"Physics","chapter":"Optics","durationMinutes":25,"studyBlockId":null}`                                      | `201`: `{"data":{"xpEarned":50,"newStreak":4,"unlockedBadges":["first_session"]}}`       | `400`, `401`, `422`, `429` · **20 req/hour per user**        |
| **`GET`** `/api/v1/flashcards/due`                   | Fetch due SM-2 flashcards                                   | **Yes** (`student+`)       | `?subject=&limit=20`                    | None                                                                                                                     | `200`: `{"data":[...],"totalDue":14}`                                                    | `401`, `429` · **60 req/min per user**                       |
| **`POST`** `/api/v1/flashcards/:id/review`           | Submit SM-2 rating (`again\|hard\|good\|easy`)              | **Yes** (`student+` owner) | `Authorization: Bearer <jwt>`           | `{"rating":"good"}`                                                                                                      | `200`: `{"data":{"nextReviewAt":"...","intervalDays":6}}`                                | `401`, `403`, `404`, `422`, `429` · **60 req/min per user**  |
| **`GET`** `/api/v1/badges`                           | List all badges with user unlock timestamps                 | **Yes** (`student+`)       | `Authorization: Bearer <jwt>`           | None                                                                                                                     | `200`: `{"data":[{"code":"first_session","unlocked":true,"earnedAt":"..."}]}`            | `401`, `429` · **60 req/min per user**                       |

---

## Section 4 — Request / Response Schemas

### Standardized Error Response

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "The requested study note could not be found.",
    "requestId": "req_01JEC8N9A2K4"
  }
}
```

### Validation Error Response (`422 Unprocessable Entity`)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields failed validation.",
    "details": {
      "fields": [
        { "field": "durationMinutes", "message": "Must be between 5 and 240 minutes." },
        { "field": "subject", "message": "Subject is required." }
      ]
    },
    "requestId": "req_01JEC8N9B7M1"
  }
}
```

### Paginated Collection Response

```json
{
  "data": [{ "id": "550e8400-e29b-41d4-a716-446655440000", "title": "Snell's Law Notes" }],
  "page": 1,
  "limit": 20,
  "total": 45,
  "hasMore": true
}
```

### Single Resource & Empty Success Patterns

- **Single Resource (`200` / `201`):** `{ "data": { ... } }`
- **Delete / Logout (`204 No Content`):** Empty body.

---

## Section 5 — Input Validation & Sanitization

- **Validation Library:** **Zod (`3.24.2`)** shared between client forms and server handlers/Edge Functions.
- **Validation Rules per Field:**
  - `email`: valid RFC email, max `255` chars, lowercased & trimmed.
  - `password`: min `8` chars (max `72` bcrypt limit), required on signup/login.
  - `displayName`: trimmed string, `1–60` chars.
  - `subject` / `chapter`: trimmed string, `1–60` (`subject`) and `1–120` (`chapter`).
  - `title`: `1–160` chars; `message` / `hintText`: `1–240` / `1–500` chars.
  - `durationMinutes`: integer `1–240`; `page`: integer `>= 1`; `limit`: integer `1–50` (default `20`).
- **Sanitization Before Storing:**
  - Normalize all strings to **Unicode NFC** and strip null bytes (`\0`).
  - Strip unsafe raw `<script>`, `<iframe>`, `on*=` event handlers, and `javascript:` URIs from Markdown/TipTap HTML using **DOMPurify** before rendering or persisting rich previews.
  - Parameterized SQL queries / PostgREST bindings only (never string-interpolated SQL).
- **File Upload Allow-List:**
  - PDFs: `application/pdf` only, max **`25 MB`**.
  - Images (note attachments / struggle snips): `image/png`, `image/jpeg`, `image/webp` only, max **`6 MB`**.
- **Request Size Limits:** Max **`64 KB`** for standard JSON API calls; max **`2 MB`** for rich note JSON bodies.

---

## Section 6 — Rate Limiting

- **Rule:** Rate limiting is enforced on **every endpoint** (no unthrottled routes).
- **Global Rate Limits:**
  - Per IP (unauthenticated): **120 requests/minute**.
  - Per Authenticated User: **180 requests/minute**.
- **Per-Endpoint Strict Limits:**
  - `POST /auth/login`: **10 req / 15 min per IP**.
  - `POST /auth/signup` & `/password-reset/*`: **3–5 req / 15 min per IP**.
  - `POST /pdfs/upload-url`: **10 uploads / hour per user**.
  - `POST /buddies/struggles`: **10 struggles / day per user**; responses **30 / hour per user**.
- **Rate Limit Response (`429 Too Many Requests`):**
  - Includes headers: `Retry-After: 42`, `X-RateLimit-Limit: 10`, `X-RateLimit-Remaining: 0`, `X-RateLimit-Reset: 1764840000`.
  - Body: `{"error":{"code":"RATE_LIMIT_EXCEEDED","message":"Too many requests. Please wait 42 seconds.","requestId":"..."}}`.
- **Distributed Rate Limiting:** Enforced at the Cloudflare edge via **Cloudflare Rate Limiting / Durable Objects** (or Upstash Redis sliding-window counters) so limits hold across all edge worker PoPs.

---

## Section 7 — Security Headers

- **HSTS:** `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- **CSRF Protection:** API endpoints require explicit `Authorization: Bearer <jwt>` headers (immune to ambient cookie CSRF); any SSR preference cookies include `SameSite=Lax` + CSRF double-submit token on state-changing form posts.
- **CORS Policy:**
  - `Access-Control-Allow-Origin`: Exact allowlist (`https://studybuddyspace.com`, `https://www.studybuddyspace.com`, `http://localhost:5173` in dev — **never `*` with credentials**).
  - `Access-Control-Allow-Methods`: `GET, POST, PUT, PATCH, DELETE, OPTIONS`
  - `Access-Control-Allow-Headers`: `Authorization, Content-Type, X-Request-Id`
  - `Access-Control-Allow-Credentials`: `true`
- **Content Security Policy (CSP):**
  `default-src 'self'; script-src 'self' https://js.puter.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.supabase.co https://lh3.googleusercontent.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.puter.com https://*.puter.com https://*.sentry.io https://*.posthog.com; frame-ancestors 'none'; object-src 'none';`
- **MIME Sniffing:** `X-Content-Type-Options: nosniff`
- **Clickjacking:** `X-Frame-Options: DENY`
- **Referrer Policy:** `Referrer-Policy: strict-origin-when-cross-origin`
- **Secure Cookie Flags:** `Secure; HttpOnly; SameSite=Lax; Path=/`

---

## Section 8 — Pricing (Server-Side)

- **v1 Status:** **Free** for all students during initial beta (no checkout endpoints active in v1).
- **Server-Side Pricing Rule (v1.5/v2 Readiness):**
  - When paid tiers (e.g., _Exam Sprint Pass_) launch, **100% of plan prices, currency conversion, and coupon/discount math live server-side** in Postgres (`plans`, `coupons`) + Edge checkout creation.
  - The client **never** sends a `price`, `amount`, or `discountPercent`—only `{ "planId": "exam_sprint_monthly", "couponCode": "BOARD20" }`.
  - Frontend fetches display prices exclusively from `GET /api/v1/plans`.

---

## Section 9 — AI Usage (Not Applicable on Backend API)

- **Decision:** **Zero server-side AI API endpoints.** Study Buddy's AI Doubt Solver (`/solve`) executes **client-side via Puter.js (`puter.ai.chat`)** under each student's own Puter session and user-scoped quota.
- **Benefits:** Zero AI API keys stored on the backend, `$0` server AI cost, and automatic per-user quota isolation handled by Puter.
- **Input/Output Safety Rule:** When a student clicks **"Save to Note"** or **"Log Mistake"** to persist Puter.js-generated hints into `POST /api/v1/notes` or `/mistakes`, the API still runs full **Zod validation + DOMPurify HTML/Markdown sanitization** so any unexpected markup or prompt-injected HTML returned by the model cannot cause Stored XSS.

---

## Section 10 — Error Handling

- **Standardized Envelope:** Every `4xx`/`5xx` response returns `{ "error": { "code", "message", "details?", "requestId" } }`.
- **Machine-Readable Error Codes:**
  - `VALIDATION_ERROR` (`422`), `BAD_REQUEST` (`400`), `UNAUTHORIZED` (`401`), `FORBIDDEN` (`403`), `RESOURCE_NOT_FOUND` (`404`), `CONFLICT` (`409`), `PAYLOAD_TOO_LARGE` (`413`), `RATE_LIMIT_EXCEEDED` (`429`), `INTERNAL_ERROR` (`500`), `SERVICE_UNAVAILABLE` (`503`).
- **User-Friendly Messages & No Stack Leaks:** Clients receive clear, actionable messages; stack traces, SQL errors, and internal table/column names are **never** returned in responses.
- **Server-Side Logging:** Every error logs structured JSON (`requestId`, `userId`, `route`, `errorCode`, `stack`) to Cloudflare/Supabase logs & Sentry for tracing.
- **Dev vs. Production:** Local `development` may include `details.debug` hints in server logs; `production` strictly suppresses all internal diagnostics.

---

## Section 11 — File Uploads

- **Allowed File Types (Strict Allow-List):**
  - **PDFs:** `application/pdf` (`.pdf`) — verified by MIME type **and** `%PDF-` magic-byte check.
  - **Images:** `image/png`, `image/jpeg`, `image/webp` — verified by magic bytes.
- **Max File Size:** **`25 MB`** for PDFs; **`6 MB`** for images (enforced both in `upload-url` pre-check and Storage bucket policy).
- **Direct Signed URL Upload (No Backend Proxy):**
  1. Client calls `POST /api/v1/pdfs/upload-url` with filename, MIME type, and byte size.
  2. Server validates quota (`<= 10 uploads/hr`), generates a short-lived (**5-minute**) **Supabase Storage signed upload URL** scoped strictly to `pdfs/{user_id}/{uuid}.pdf`.
  3. Client uploads binary directly to Supabase Storage over HTTPS (never buffering 25 MB files in Cloudflare Workers).
  4. Client confirms metadata via `POST /api/v1/pdfs`.
- **Malware & Abuse Controls:**
  - Reject executable/script MIME types (`.exe`, `.html`, `.svg` blocked to prevent SVG XSS).
  - Restrict upload velocity (`10 uploads/hour/user`) and per-user total storage cap (e.g., `250 MB` free beta).
  - Post-v1: Trigger async ClamAV / cloud malware scan webhook on `storage.objects` insert before marking `scan_status = 'clean'`.
- **Private Storage & No Directory Listing:** All user buckets (`pdfs`, `note-assets`, `doubt-snips`) are **private** with directory listing disabled; downloads require authenticated short-lived signed URLs (`15-minute` TTL).

---

## API Security Checklist

- [x] Every endpoint enforces auth/RBAC or explicit public read-only scope (`share/notes/:slug`)
- [x] All inputs validated with Zod and sanitized before storage/rendering
- [x] Rate limiting configured globally and strictly on auth/write/upload routes (`429` + `Retry-After`)
- [x] Security headers (HSTS, CSP with Puter.js allowlist, CORS allowlist, `nosniff`, `DENY`) defined
- [x] Standardized error envelope with `requestId` and zero stack-trace leakage
- [x] Direct signed-URL uploads with strict MIME/magic-byte allow-list and private buckets
- [x] Zero server-side AI API keys or AI proxy endpoints (Puter.js client-side)
