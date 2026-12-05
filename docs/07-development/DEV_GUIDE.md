# Developer Guide — Study Buddy

> Last updated: 2026-12-05

## 1. Prerequisites

- Node.js 22+ & npm
- Supabase CLI (`npx supabase --version`) for database migrations & typegen
- Environment variables copied from `.env.example` to `.env` (never commit `.env`)

## 2. Folder Structure

- `docs/01-project` .. `docs/08-operations`: Product, architecture, design, legal, security, privacy, dev, ops docs.
- `src/routes/`: TanStack Start file-based pages & `api.*.ts` server handlers.
- `src/components/`: UI primitives (`ui/`), `AppShell`, `PomodoroDock`, `BrandLogo`, `ThemeToggle`, `OfflineBanner`.
- `src/config/`: Curriculum definitions (`study.ts` — CBSE/ICSE/State, Class 9-12 streams, College courses, subjects, tones).
- `src/hooks/`: `usePomodoro`, `useOfflineSync`, `use-mobile`.
- `src/lib/`: `auth.tsx`, `ai.ts` (Puter.js + `detectPromptInjection`).
- `src/server/`: `http.ts` (CORS, CSP/HSTS headers, error envelope), `security.ts` (rate limiting, RBAC, audit logging).
- `src/services/` & `src/types/`: Shared TypeScript domain contracts and service helpers.
- `src/utils/`: `crypto.ts` (Web Crypto AES-GCM), `offlineDb.ts` (encrypted IndexedDB wrapper), `sanitize.ts`.
- `tests/unit/`, `tests/integration/`, `tests/e2e/`: Automated tests.

## 3. Common Commands

- `npm run dev`: Start local Vite + TanStack Start dev server on `http://localhost:5173`.
- `npm run lint`: Run ESLint (with Prettier formatting check).
- `npx tsc --noEmit`: Strict TypeScript check.
- `npm test`: Run automated unit tests (`tests/unit/*.test.ts`).
- `npm run build`: Build client + SSR Cloudflare Worker bundles.
- `npx supabase db push --yes`: Apply new SQL migrations in `supabase/migrations/`.
