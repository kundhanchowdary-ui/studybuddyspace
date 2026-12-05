# Privacy Policy — Study Buddy (`studybuddyspace`)

> **Effective Date:** December 5, 2026 · **Version:** `v1.3`
> _Informational template only — not legal advice. Obtain qualified legal review before launch._

## 1. Personal Information Collected

- **Account & Auth:** Email address, display name, salted/hashed password or Google OAuth subject ID (`auth.users`), and server-verified COPPA 13+ attestation.
- **Academic Profile & Workspace Data:** Class level, board, stream/course, enrolled subjects, focus session logs, XP/badges, classrooms/groups, course progress, code notebooks, and buddy struggles.
- **Uploads:** Profile avatars (`<= 6 MB`) and PDFs/images (`<= 25 MB`).
- **Security Telemetry:** Hashed client IP (`ip_hash`), request IDs, user-agent headers, and `security_events` / `contact_inquiries`.

## 2. Why We Collect & How We Use It

- Authenticate and protect sessions with CSRF, rate limiting, MFA, and intrusion detection.
- Personalize curriculum subjects, sync classrooms, calculate XP/streaks, and fulfill user rights requests.

## 3. Storage & Third-Party Processors

- **Supabase Cloud:** PostgreSQL (AES-256 at rest, RLS on all 30 tables), Auth, Realtime, Storage (`avatars`, private `study-uploads`).
- **Cloudflare Edge:** TLS/HTTPS routing and HTTP security headers.
- **Puter.js (`js.puter.com`):** Client-invoked AI tutoring under user quota; receives only academic subject and sanitized study prompt text (never account emails or secrets).
- **Local IndexedDB (`studybuddy-offline`):** Web Crypto AES-256-GCM encrypted offline cache.

## 4. Retention & Data Subject Rights (GDPR / DPDP / CCPA)

- Active account records retained until deletion; `security_events` & rate buckets purged after 90 days (`purge_expired_security_events`); inactive sessions auto-lock after 30 minutes.
- **Access & Portability:** Export workspace JSON in `/profile` -> Account.
- **Correction:** Edit details in `/profile` -> Settings.
- **Deletion:** Permanent erasure via `/profile` -> Delete account (`POST /api/account/delete`).
- **Objection / Opt-Out:** Cookie Preferences modal + email opt-out/unsubscribe.
- **Privacy Contact:** `privacy@[yourdomain.example]` or `/contact`.
