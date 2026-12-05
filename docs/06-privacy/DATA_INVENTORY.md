# Data Inventory, Retention & Third-Party Processors — Study Buddy

> Last updated: 2026-12-05

## 1. Data Stores

| Store                            | Location       | Contents                                                                                                                    | Retention                                      |
| -------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Supabase Auth                    | Supabase Cloud | Email, salted password hash, OAuth identity                                                                                 | Until account deletion (`/api/account/delete`) |
| Supabase Postgres (`public`)     | Supabase Cloud | Profiles, subjects, focus sessions, struggles, rooms, messages, polls, attendance, courses, code notebooks, security events | Active lifetime of account or deleted room     |
| Supabase Storage                 | Supabase Cloud | `avatars` (user profile photos, max 6 MB), `study-uploads` (private uploads, max 25 MB)                                     | Until deleted by owner or account deletion     |
| IndexedDB (`studybuddy-offline`) | User browser   | Notes, PDF metadata, flashcards (SM-2), weekly planner blocks, local notebooks, offline sync outbox (AES-GCM encrypted)     | Cleared on explicit delete / account deletion  |

## 2. Sub-Processors

- **Supabase:** Authentication, PostgreSQL, Realtime WebSockets, Object Storage.
- **Puter.js (`js.puter.com`):** Client-invoked user-pays AI inference for doubt solving, note summarization, flashcards, and code hints.
- **Cloudflare / Edge Host (when deployed):** SSR & HTTP API edge hosting.

## 3. Secrets & Configuration Hygiene

- `.env` is strictly excluded from git via `.gitignore` and never committed; `.env.example` documents required keys without live secrets.
