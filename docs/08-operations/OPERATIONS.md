# Operations, Release Checklist & Incident Recovery — Study Buddy

> Last updated: 2026-12-05

## 1. Pre-Release Checklist

1. Confirm `.env` is untracked (`git check-ignore -v .env`) and `.env.example` matches required keys.
2. Push pending migrations: `npx supabase db push --yes`.
3. Verify RLS enabled across all `public` tables and auth password policy (`password_min_length >= 8`).
4. Run quality gates:
   - `npm run lint` (0 errors)
   - `npx tsc --noEmit` (0 errors)
   - `npm run format -- --check`
   - `npm test` (all pass)
   - `npm run build` (passes cleanly)
5. Smoke test `/api/health` and core flows (Auth, Onboarding/Settings, Notes+PDF, Planner, Rooms+Chat, Courses, Code & Block Lab).

## 2. Monitoring & Diagnostics

- Health check endpoint: `GET /api/health` verifies database connectivity.
- Security audit trail: `public.security_events` records origin blocks, invalid auth tokens, prompt-injection attempts, rate-limit hits, and account deletions.

## 3. GitHub Desktop Workflow

- Local `main` contains all verified commits; open GitHub Desktop -> Add Local Repository (`studybuddyspace`) -> click **Push origin** to publish to `https://github.com/kundhanchowdary-ui/studybuddyspace`.
