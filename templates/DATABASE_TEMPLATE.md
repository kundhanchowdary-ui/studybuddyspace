# Database Design Specification — Study Buddy (`studybuddyspace`)

> **Document Status:** Phase 5 — Complete Database & Data Architecture (Pre-Backend Implementation Gate)  
> **Date:** December 4, 2026  
> **Synthesized Using:** `agency-backend-architect`, `agency-data-engineer`, `agency-privacy-engineer`, `agency-software-architect`  
> **Approved Inputs:** [PRD.md](../docs/01-project/PRD.md), [ARCHITECTURE.md](../docs/02-architecture/ARCHITECTURE.md)  
> **Scope Rule:** Schema, relationships, indexes, encryption, RLS, backups, migrations, and permissions only. No backend code modified in this phase.

---

## Section 1 — Database Selection (Confirmed from Phase 2)

- **Database Type:** Relational SQL Database (ACID-compliant, normalized relational model with JSONB extension for semi-structured PDF annotation payloads).
- **Specific Product:** **PostgreSQL 15+** (via **Supabase Managed PostgreSQL**).
- **Hosting:** **Managed Cloud (`Supabase Cloud`, `ap-south-1` Mumbai)** — closest primary region to our initial Class 9–college Indian beta cohort, fronted globally by Cloudflare Workers.
- **Reasoning (Data Shape, Relationships, Query Patterns, Scale):**
  - **Data Shape & Relationships:** Study Buddy's domain is strongly relational (`users → profiles → subjects → notes / pdf_documents / pdf_annotations / study_blocks / exams / flashcards / mistakes / struggles → struggle_responses`). Foreign keys and `ON DELETE CASCADE` guarantee referential integrity and complete Right-to-Be-Forgotten erasure (`agency-privacy-engineer`).
  - **Query Patterns:** High-frequency point lookups by `user_id`, filtered range queries (`notes` by `subject`/`chapter`, `flashcards` due where `next_review_at <= now()`), atomic RPC state transitions (`complete_focus_session` updating XP + timezone-aware streak + badges in one transaction), and `< 200ms` full-text search via native `tsvector` GIN indexes.
  - **Scale:** Designed cleanly for `100` to `100,000+` students with sub-20ms indexed queries, cursor pagination, and zero full-table scans.

---

## Section 2 — Entities & Tables

### Entity Overview

| Table                                  | Schema   | Description                                                                                     | Primary Key | Foreign Keys                                                                                |
| :------------------------------------- | :------- | :---------------------------------------------------------------------------------------------- | :---------- | :------------------------------------------------------------------------------------------ |
| **`auth.users`**                       | `auth`   | Supabase-managed identity store (email, bcrypt/argon2 password hash, verification, soft delete) | `id (UUID)` | —                                                                                           |
| **`auth.sessions` / `refresh_tokens`** | `auth`   | Supabase-managed session & hashed token store (never exposed directly to client)                | `id (UUID)` | `user_id → auth.users(id)`                                                                  |
| **`profiles`**                         | `public` | 1:1 student academic profile, XP, streak, timezone, privacy & COPPA attestation                 | `id (UUID)` | `id → auth.users(id)`                                                                       |
| **`user_subjects`**                    | `public` | Subjects and active chapters selected by a student                                              | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`notes`**                            | `public` | Chapter-organized rich Markdown/TipTap notes, KaTeX, tags, public share slug, FTS vector        | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`pdf_documents`**                    | `public` | Uploaded PDF metadata, private storage path, page order, and bookmarks                          | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`pdf_annotations`**                  | `public` | Per-page non-destructive highlights, freehand ink strokes, shapes, and sticky notes             | `id (UUID)` | `pdf_id → pdf_documents(id)`, `user_id → profiles(id)`                                      |
| **`exams`**                            | `public` | Target exam countdowns (Board/JEE/NEET/Semester)                                                | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`study_blocks`**                     | `public` | Scheduled daily/weekly planner blocks linked to Pomodoro sprints, notes, or PDFs                | `id (UUID)` | `user_id → profiles(id)`, `linked_note_id → notes(id)`, `linked_pdf_id → pdf_documents(id)` |
| **`struggles`**                        | `public` | Live "I'm stuck on this chapter" peer signals with moderation counters                          | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`struggle_responses`**               | `public` | Persisted `Wave 👋` nudges and structured hints on a struggle signal                            | `id (UUID)` | `struggle_id → struggles(id)`, `responder_id → profiles(id)`                                |
| **`moderation_reports`**               | `public` | Abuse/spam reports for struggles and hint replies                                               | `id (UUID)` | `reporter_id → profiles(id)`                                                                |
| **`focus_sessions`**                   | `public` | Completed Pomodoro sprint logs driving XP, streaks, and planner completion                      | `id (UUID)` | `user_id → profiles(id)`, `study_block_id → study_blocks(id)`                               |
| **`flashcards`**                       | `public` | Spaced-repetition (SM-2) recall cards generated from notes, PDFs, or AI solves                  | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`mistakes`**                         | `public` | Chapter Mistake Book tracking unresolved vs. mastered problem errors                            | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`user_badges`**                      | `public` | Earned achievement badges per student                                                           | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`notifications`**                    | `public` | In-app Realtime notifications (buddy waves, planner reminders, due cards)                       | `id (UUID)` | `user_id → profiles(id)`                                                                    |
| **`audit_logs`**                       | `public` | Immutable security & compliance audit trail (deletions, exports, role/policy actions)           | `id (UUID)` | `actor_user_id → profiles(id)`                                                              |

### Complete PostgreSQL DDL

```sql
-- ============================================================================
-- 1. ENUM TYPES (Fixed-choice domain constraints)
-- ============================================================================
CREATE TYPE public.user_role AS ENUM ('student', 'moderator', 'admin');
CREATE TYPE public.annotation_type AS ENUM ('highlight', 'ink', 'shape', 'text_note');
CREATE TYPE public.study_block_status AS ENUM ('planned', 'in_progress', 'done', 'skipped');
CREATE TYPE public.struggle_response_type AS ENUM ('wave', 'hint');
CREATE TYPE public.moderation_target_type AS ENUM ('struggle', 'struggle_response');
CREATE TYPE public.flashcard_source_type AS ENUM ('manual', 'note', 'pdf', 'ai_solve');
CREATE TYPE public.mistake_status AS ENUM ('unresolved', 'mastered');

-- ============================================================================
-- 2. IDENTITY & ACADEMIC PROFILE
-- ============================================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'Student' CHECK (char_length(display_name) BETWEEN 1 AND 60),
  avatar_url TEXT,
  class_level TEXT CHECK (char_length(class_level) <= 40),
  board TEXT CHECK (char_length(board) <= 40),
  bio TEXT CHECK (char_length(bio) <= 300),
  timezone TEXT NOT NULL DEFAULT 'UTC' CHECK (char_length(timezone) <= 64),
  role public.user_role NOT NULL DEFAULT 'student',
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_study_date DATE,
  total_focus_minutes INTEGER NOT NULL DEFAULT 0 CHECK (total_focus_minutes >= 0),
  is_online BOOLEAN NOT NULL DEFAULT false,
  show_in_buddy_feed BOOLEAN NOT NULL DEFAULT true,
  age_attested_13_plus BOOLEAN NOT NULL DEFAULT false,
  onboarded BOOLEAN NOT NULL DEFAULT false,
  preferences JSONB NOT NULL DEFAULT '{"theme":"system","focus_min":25,"break_min":5}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE public.user_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 60),
  current_chapter TEXT CHECK (char_length(current_chapter) <= 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, subject)
);

-- ============================================================================
-- 3. ORGANIZED NOTES & PUBLIC SHARING
-- ============================================================================
CREATE TABLE public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 60),
  chapter TEXT NOT NULL DEFAULT 'General' CHECK (char_length(chapter) BETWEEN 1 AND 120),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  content_md TEXT NOT NULL DEFAULT '',
  content_json JSONB,
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  is_public BOOLEAN NOT NULL DEFAULT false,
  share_slug TEXT UNIQUE CHECK (share_slug IS NULL OR char_length(share_slug) BETWEEN 8 AND 64),
  search_tsv TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(subject, '') || ' ' || coalesce(chapter, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(content_md, '')), 'C')
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- ============================================================================
-- 4. INTERACTIVE PDF DOCUMENTS & ANNOTATIONS
-- ============================================================================
CREATE TABLE public.pdf_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 60),
  chapter TEXT NOT NULL DEFAULT 'General' CHECK (char_length(chapter) BETWEEN 1 AND 120),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  storage_path TEXT NOT NULL UNIQUE,
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 26214400), -- 25 MB max
  page_count INTEGER NOT NULL DEFAULT 1 CHECK (page_count >= 1),
  page_order JSONB NOT NULL DEFAULT '[]'::jsonb,
  bookmarks JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE public.pdf_annotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pdf_id UUID NOT NULL REFERENCES public.pdf_documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  annotation_type public.annotation_type NOT NULL,
  color TEXT NOT NULL DEFAULT '#facc15' CHECK (char_length(color) <= 20),
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. STUDY SCHEDULE & EXAM PLANNER
-- ============================================================================
CREATE TABLE public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 60),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  exam_date DATE NOT NULL,
  target_score TEXT CHECK (char_length(target_score) <= 40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.study_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 60),
  chapter TEXT NOT NULL CHECK (char_length(chapter) BETWEEN 1 AND 120),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  scheduled_start TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 25 CHECK (duration_minutes BETWEEN 5 AND 240),
  status public.study_block_status NOT NULL DEFAULT 'planned',
  linked_note_id UUID REFERENCES public.notes(id) ON DELETE SET NULL,
  linked_pdf_id UUID REFERENCES public.pdf_documents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 6. CHAPTER STRUGGLE FEED & MODERATION
-- ============================================================================
CREATE TABLE public.struggles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 60),
  chapter TEXT NOT NULL CHECK (char_length(chapter) BETWEEN 1 AND 120),
  class_level TEXT CHECK (char_length(class_level) <= 40),
  message TEXT CHECK (char_length(message) <= 240),
  snip_storage_path TEXT,
  resolved BOOLEAN NOT NULL DEFAULT false,
  report_count INTEGER NOT NULL DEFAULT 0 CHECK (report_count >= 0),
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.struggle_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  struggle_id UUID NOT NULL REFERENCES public.struggles(id) ON DELETE CASCADE,
  responder_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  response_type public.struggle_response_type NOT NULL,
  hint_text TEXT CHECK (hint_text IS NULL OR char_length(hint_text) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_hint_required_for_hint_type CHECK (
    response_type = 'wave' OR (hint_text IS NOT NULL AND char_length(trim(hint_text)) > 0)
  )
);

CREATE TABLE public.moderation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type public.moderation_target_type NOT NULL,
  target_id UUID NOT NULL,
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 240),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reporter_id, target_type, target_id)
);

-- ============================================================================
-- 7. FOCUS SESSIONS, FLASHCARDS, MISTAKES & BADGES
--    (Note: AI Doubt Solver runs client-side via Puter.js User-Pays quotas;
--     zero server AI API keys or ai_usage_logs table required.)
-- ============================================================================
CREATE TABLE public.focus_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT CHECK (char_length(subject) <= 60),
  chapter TEXT CHECK (char_length(chapter) <= 120),
  study_block_id UUID REFERENCES public.study_blocks(id) ON DELETE SET NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 1 AND 240),
  xp_earned INTEGER NOT NULL DEFAULT 0 CHECK (xp_earned >= 0),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.flashcards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 60),
  chapter TEXT NOT NULL DEFAULT 'General' CHECK (char_length(chapter) BETWEEN 1 AND 120),
  front_md TEXT NOT NULL CHECK (char_length(front_md) BETWEEN 1 AND 1000),
  back_md TEXT NOT NULL CHECK (char_length(back_md) BETWEEN 1 AND 2000),
  source_type public.flashcard_source_type NOT NULL DEFAULT 'manual',
  source_id UUID,
  ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50 CHECK (ease_factor >= 1.30),
  interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
  repetitions INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.mistakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 60),
  chapter TEXT NOT NULL DEFAULT 'General' CHECK (char_length(chapter) BETWEEN 1 AND 120),
  question_md TEXT NOT NULL CHECK (char_length(question_md) BETWEEN 1 AND 2000),
  mistake_reason TEXT CHECK (char_length(mistake_reason) <= 300),
  fix_note_md TEXT,
  image_path TEXT,
  status public.mistake_status NOT NULL DEFAULT 'unresolved',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_code TEXT NOT NULL CHECK (char_length(badge_code) BETWEEN 2 AND 50),
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_code)
);

-- ============================================================================
-- 8. NOTIFICATIONS & IMMUTABLE AUDIT LOGS
-- ============================================================================
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (char_length(type) BETWEEN 2 AND 40),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  body TEXT CHECK (char_length(body) <= 300),
  link_url TEXT CHECK (char_length(link_url) <= 200),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (char_length(action) BETWEEN 2 AND 80),
  target_type TEXT NOT NULL CHECK (char_length(target_type) BETWEEN 2 AND 60),
  target_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## Section 3 — Relationships & Cascade Rules

| Relationship                                                                                                                                                             | Type               | Join / Link                                                | `ON DELETE` Behavior & Rationale                                                                               |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------- | :--------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------- |
| `auth.users` ↔ `profiles`                                                                                                                                                | **1:1**            | `profiles.id = auth.users.id`                              | **`CASCADE`**: Deleting an auth user removes their profile and triggers downstream cleanup.                    |
| `profiles` → `user_subjects`, `notes`, `pdf_documents`, `exams`, `study_blocks`, `struggles`, `focus_sessions`, `flashcards`, `mistakes`, `user_badges`, `notifications` | **1:N**            | `*.user_id → profiles.id`                                  | **`CASCADE`**: Guarantees complete Right-to-Be-Forgotten (DSAR) erasure across all user-owned tables.          |
| `pdf_documents` → `pdf_annotations`                                                                                                                                      | **1:N**            | `pdf_annotations.pdf_id → pdf_documents.id`                | **`CASCADE`**: Removing a PDF deletes all per-page highlights, ink strokes, and sticky notes.                  |
| `struggles` → `struggle_responses`                                                                                                                                       | **1:N**            | `struggle_responses.struggle_id → struggles.id`            | **`CASCADE`**: Deleting a struggle removes its waves and hint replies.                                         |
| `study_blocks` ↔ `notes` / `pdf_documents` / `focus_sessions`                                                                                                            | **1:N (Optional)** | `linked_note_id`, `linked_pdf_id`, `study_block_id`        | **`SET NULL`**: Deleting a note, PDF, or planned block preserves historical completed focus XP & session logs. |
| `profiles` ↔ `struggles` (via `struggle_responses`)                                                                                                                      | **M:N**            | `struggle_responses (struggle_id, responder_id)`           | **`CASCADE`** from both sides so neither deleted users nor deleted struggles leave orphan responses.           |
| `profiles` ↔ `moderation_reports`                                                                                                                                        | **M:N**            | `moderation_reports (reporter_id, target_type, target_id)` | **`CASCADE`** on `reporter_id`; unique constraint prevents duplicate report brigading by the same user.        |
| `profiles` → `audit_logs`                                                                                                                                                | **1:N**            | `audit_logs.actor_user_id → profiles.id`                   | **`SET NULL`**: Preserves immutable compliance/security audit records even after a user account is deleted.    |

---

## Section 4 — Indexes & Query Performance

> **Rule:** Every production `WHERE`, `JOIN`, `ORDER BY`, and full-text search query must resolve via an index—zero sequential scans on production tables.

| Table                | Index Name                      | Columns / Type                                                                     | Query Pattern Served                                                           |
| :------------------- | :------------------------------ | :--------------------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| `notes`              | `idx_notes_user_tree`           | `(user_id, subject, chapter, updated_at DESC) WHERE deleted_at IS NULL`            | Partial composite index for `/notes` sidebar tree & active notes               |
| `notes`              | `idx_notes_share_slug`          | `UNIQUE (share_slug) WHERE is_public = true AND deleted_at IS NULL`                | Instant `O(log n)` lookup for public `/share/note/:slug`                       |
| `notes`              | `idx_notes_fts`                 | `GIN (search_tsv)`                                                                 | `< 200ms` full-text search (`Ctrl+K`) across note titles, chapters, and bodies |
| `notes`              | `idx_notes_tags`                | `GIN (tags)`                                                                       | Fast array tag filtering (`tags @> ARRAY['formula']`)                          |
| `pdf_documents`      | `idx_pdfs_user_subject`         | `(user_id, subject, updated_at DESC) WHERE deleted_at IS NULL`                     | `/pdfs` library listing excluding soft-deleted files                           |
| `pdf_annotations`    | `idx_pdf_ann_doc_page`          | `(pdf_id, page_number)`                                                            | Loads annotations for visible PDF viewport pages only                          |
| `study_blocks`       | `idx_study_blocks_user_sched`   | `(user_id, scheduled_start)`                                                       | `/planner` day/week calendar range queries                                     |
| `exams`              | `idx_exams_user_date`           | `(user_id, exam_date)`                                                             | Upcoming exam countdown strip on `/planner` & `/dashboard`                     |
| `struggles`          | `idx_struggles_active_feed`     | `(created_at DESC) WHERE resolved = false AND is_hidden = false`                   | Partial index for live `/buddies` feed (skips resolved/hidden rows)            |
| `struggles`          | `idx_struggles_subject_chapter` | `(subject, chapter, created_at DESC) WHERE resolved = false AND is_hidden = false` | Filtered chapter matching in `/buddies`                                        |
| `struggle_responses` | `idx_responses_struggle`        | `(struggle_id, created_at ASC)`                                                    | Fetching waves & hints for a struggle card                                     |
| `focus_sessions`     | `idx_focus_user_completed`      | `(user_id, completed_at DESC)`                                                     | Dashboard weekly focus totals & session history                                |
| `flashcards`         | `idx_flashcards_due_queue`      | `(user_id, next_review_at) INCLUDE (subject, chapter)`                             | Covering index for daily SM-2 due review queue                                 |
| `mistakes`           | `idx_mistakes_user_status`      | `(user_id, status, subject, created_at DESC)`                                      | `/mistakes` unresolved vs. mastered chapter filtering                          |
| `notifications`      | `idx_notifications_unread`      | `(user_id, created_at DESC) WHERE is_read = false`                                 | Partial index for unread notification bell badge & dropdown                    |
| `audit_logs`         | `idx_audit_actor_time`          | `(actor_user_id, created_at DESC)`                                                 | Security/compliance lookup by actor and time                                   |

```sql
-- Notes indexes (tree, public share, FTS, tags)
CREATE INDEX idx_notes_user_tree ON public.notes (user_id, subject, chapter, updated_at DESC) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_notes_share_slug ON public.notes (share_slug) WHERE is_public = true AND deleted_at IS NULL;
CREATE INDEX idx_notes_fts ON public.notes USING GIN (search_tsv);
CREATE INDEX idx_notes_tags ON public.notes USING GIN (tags);

-- PDFs & Annotations
CREATE INDEX idx_pdfs_user_subject ON public.pdf_documents (user_id, subject, updated_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_pdf_ann_doc_page ON public.pdf_annotations (pdf_id, page_number);

-- Planner & Exams
CREATE INDEX idx_study_blocks_user_sched ON public.study_blocks (user_id, scheduled_start);
CREATE INDEX idx_exams_user_date ON public.exams (user_id, exam_date);

-- Struggles & Responses
CREATE INDEX idx_struggles_active_feed ON public.struggles (created_at DESC) WHERE resolved = false AND is_hidden = false;
CREATE INDEX idx_struggles_subject_chapter ON public.struggles (subject, chapter, created_at DESC) WHERE resolved = false AND is_hidden = false;
CREATE INDEX idx_responses_struggle ON public.struggle_responses (struggle_id, created_at ASC);

-- Focus, Flashcards, Mistakes, Notifications & Audit
CREATE INDEX idx_focus_user_completed ON public.focus_sessions (user_id, completed_at DESC);
CREATE INDEX idx_flashcards_due_queue ON public.flashcards (user_id, next_review_at) INCLUDE (subject, chapter);
CREATE INDEX idx_mistakes_user_status ON public.mistakes (user_id, status, subject, created_at DESC);
CREATE INDEX idx_notifications_unread ON public.notifications (user_id, created_at DESC) WHERE is_read = false;
CREATE INDEX idx_audit_actor_time ON public.audit_logs (actor_user_id, created_at DESC);
```

---

## Section 5 — Data Types & Constraints

- **UUID Primary Keys (`gen_random_uuid()`):** Prevents sequential ID enumeration (`IDOR` scraping on `/share/note/:slug` or `/buddies` APIs) and enables safe offline client ID generation (`idb` outbox).
- **Timezone-Safe Timestamps (`TIMESTAMPTZ`):** Every timestamp uses `TIMESTAMPTZ DEFAULT now()` in UTC; `profiles.timezone` (IANA string, e.g., `Asia/Kolkata`) converts dates cleanly for student streak rollovers (`CURRENT_DATE AT TIME ZONE profiles.timezone`).
- **Strict `NOT NULL`, `CHECK`, and `ENUM` Rules:**
  - `xp >= 0`, `level >= 1`, `duration_minutes BETWEEN 1 AND 240`, `file_size_bytes <= 26214400` (`25 MB`), `ease_factor >= 1.30`.
  - All string inputs enforce upper character bounds matching Zod schemas (`display_name <= 60`, `title <= 160`, `message <= 240`).
  - Fixed-choice columns (`role`, `annotation_type`, `study_block_status`, `struggle_response_type`, `flashcard_source_type`, `mistake_status`) use PostgreSQL `ENUM` types.

---

## Section 6 — Encryption, Privacy Data Map & Data Protection

### PII Classification & Data Map (`agency-privacy-engineer`)

| Data Category          | Columns / Stores                                                                      | Sensitivity              | Purpose & Legal Basis                                  | Retention & Delete Path                                                                      |
| :--------------------- | :------------------------------------------------------------------------------------ | :----------------------- | :----------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| **Direct Identifiers** | `auth.users.email`, `profiles.display_name`, `avatar_url`                             | High (PII)               | Account auth & peer display (Contract)                 | Deleted immediately via `account-delete` Edge Function (`auth.admin.deleteUser` → `CASCADE`) |
| **Quasi-Identifiers**  | `profiles.class_level`, `board`, `timezone`                                           | Medium                   | Curriculum matching & local streak math (Contract)     | Deleted on account deletion; never exposed to unauthenticated callers                        |
| **User Study Content** | `notes`, `pdf_documents`, `pdf_annotations`, `flashcards`, `mistakes`, `study_blocks` | Medium–High (Private IP) | Core study workspace (Contract)                        | Soft-delete `30d` trash recovery on notes/PDFs, then hard-purged + Storage objects removed   |
| **Telemetry / Logs**   | `audit_logs`, Sentry/PostHog                                                          | Low (Pseudonymous)       | Security audit & product funnels (Legitimate Interest) | `audit_logs` anonymized (`actor_user_id = NULL`) on user delete                              |

### Encryption & Hashing Controls

- **Encryption at Rest:** AES-256 disk & snapshot encryption managed by Supabase (AWS EBS + S3 SSE-S3/KMS for PDFs and note assets).
- **Encryption in Transit:** TLS 1.3 enforced across Cloudflare Edge ↔ Client and Cloudflare/Edge Functions ↔ Supabase Postgres/Storage (`sslmode=require`).
- **Password Hashing:** Handled exclusively by Supabase GoTrue (`auth.users`) using **bcrypt / argon2id**—passwords are never stored in `public.*` tables or logged.
- **Token Hashing:** Session refresh tokens, PKCE codes, and password-reset tokens are stored as cryptographic hashes inside `auth.*` schemas (never plaintext).
- **Field-Level Protection:** No payment cards or government IDs are stored in v1; AI Doubt Solver prompts/images run client-side via Puter.js and are never stored on our servers unless explicitly saved by the student into their own `notes` or `mistakes`.

---

## Section 7 — Row-Level Security (RLS)

> **Rule:** RLS is enabled on **100% of `public.*` tables**. Unauthenticated (`anon`) access is **blocked everywhere except explicit public shared notes (`is_public = true`)**.

- **Users read & write their own data:** `notes`, `pdf_documents`, `pdf_annotations`, `exams`, `study_blocks`, `focus_sessions`, `flashcards`, `mistakes`, `notifications`, `user_subjects`, `user_badges`.
- **Authenticated peer reads (no anonymous scraping of minors):** `profiles` (only where `show_in_buddy_feed = true` or `auth.uid() = id`), `struggles` (where `is_hidden = false`), and `struggle_responses` require `auth.role() = 'authenticated'`.
- **Public read for public content:** `notes` allows `anon` / `authenticated` `SELECT` **only** when `is_public = true AND share_slug IS NOT NULL AND deleted_at IS NULL`.
- **Admin / Moderator access:** Helper function `public.is_admin()` checks `role IN ('admin', 'moderator')` on `profiles` for moderation & audit log reads (`audit_logs` is read-only for admins, insert-only via `SECURITY DEFINER` triggers/service role).

```sql
-- Enable RLS on all user tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdf_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdf_annotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.struggles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.struggle_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: Admin/Moderator check
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'moderator') AND deleted_at IS NULL
  );
$$;

-- Profiles: Own read/update; authenticated peers see non-hidden profiles; admins see all
CREATE POLICY "profiles_select_auth" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id
    OR (auth.role() = 'authenticated' AND show_in_buddy_feed = true AND deleted_at IS NULL)
    OR public.is_admin()
  );
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Standard Owner-Only CRUD Policy Pattern (applied to user_subjects, pdf_documents, pdf_annotations, exams, study_blocks, flashcards, mistakes)
CREATE POLICY "notes_select_own_or_public" ON public.notes
  FOR SELECT USING (
    (auth.uid() = user_id AND deleted_at IS NULL)
    OR (is_public = true AND share_slug IS NOT NULL AND deleted_at IS NULL)
    OR public.is_admin()
  );
CREATE POLICY "notes_write_own" ON public.notes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "pdfs_owner_all" ON public.pdf_documents
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "pdf_ann_owner_all" ON public.pdf_annotations
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "exams_owner_all" ON public.exams
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "blocks_owner_all" ON public.study_blocks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "flashcards_owner_all" ON public.flashcards
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "mistakes_owner_all" ON public.mistakes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "subjects_owner_all" ON public.user_subjects
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Struggles & Responses: Authenticated-only reads (protects minors from anonymous scraping)
CREATE POLICY "struggles_select_auth" ON public.struggles
  FOR SELECT USING (auth.role() = 'authenticated' AND (is_hidden = false OR auth.uid() = user_id OR public.is_admin()));
CREATE POLICY "struggles_insert_own" ON public.struggles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "struggles_update_own_or_admin" ON public.struggles
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "struggles_delete_own_or_admin" ON public.struggles
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "responses_select_auth" ON public.struggle_responses
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "responses_insert_own" ON public.struggle_responses
  FOR INSERT WITH CHECK (auth.uid() = responder_id);

-- Moderation, Focus, Badges, Notifications, Audit
CREATE POLICY "reports_insert_own" ON public.moderation_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "reports_admin_select" ON public.moderation_reports
  FOR SELECT USING (public.is_admin());

CREATE POLICY "focus_owner_select_insert" ON public.focus_sessions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "focus_owner_insert" ON public.focus_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "badges_select_auth" ON public.user_badges
  FOR SELECT USING (auth.role() = 'authenticated'); -- Awarded via trusted RPC/triggers

CREATE POLICY "notifications_owner_rw" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notifications_owner_update" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "audit_admin_select_only" ON public.audit_logs
  FOR SELECT USING (public.is_admin()); -- No client INSERT/UPDATE/DELETE
```

---

## Section 8 — Backup & Recovery

- **Backup Frequency:**
  - _Beta (Free Tier):_ Automated **daily** encrypted `pg_dump` via scheduled GitHub Action.
  - _Production (Supabase Pro):_ Automated **daily** physical snapshots + **continuous WAL archiving** (effectively sub-minute RPO).
- **Retention Period:**
  - Daily backups retained **30 days**; weekly snapshots retained **90 days**; soft-deleted user notes/PDFs (`deleted_at`) purged after **30 days**.
- **Point-in-Time Recovery (PITR):** Enabled on Supabase Pro (`ap-south-1`), allowing exact-second rollback prior to accidental data corruption or bad migration.
- **Restore Testing Schedule:** **Quarterly** automated restore drill into an isolated staging database, verifying row counts, foreign-key integrity, and RLS policy activation (logged in `docs/08-operations/`).

---

## Section 9 — Migrations

- **Migration Tool:** **Supabase CLI** (`supabase/migrations/<YYYYMMDDHHMMSS>_<name>.sql`), tracked in Git and applied automatically via CI/CD (`supabase db push`) on `main` merge.
- **Zero-Downtime Strategy (`agency-backend-architect` Expand-and-Contract):**
  1. **Expand:** Add new nullable columns, tables, or `CREATE INDEX CONCURRENTLY` without locking reads/writes.
  2. **Migrate / Backfill:** Run idempotent batched SQL backfills (`UPDATE ... WHERE ... LIMIT 1000`).
  3. **Contract:** Drop legacy columns/constraints only _after_ all running Cloudflare Worker instances use the new schema.
- **Rollback Strategy:** Every forward migration has a documented down-script or backward-compatible additive design; if a deployment breaks, roll back the Cloudflare Worker immediately (`< 10s`) without needing destructive schema drops, or restore via PITR for data-corrupting incidents.
- **Strict Production Rule:** **Never** run ad-hoc DDL or manual `UPDATE`/`DELETE` queries directly in the Production SQL Editor; all changes flow through PR-reviewed, CI-tested migration files.

---

## Section 10 — Database Permissions (Least Privilege)

- **No Direct Frontend Database Access:** The browser never connects to Postgres over TCP (`5432`). All queries route through Supabase's HTTPS API Gateway (PostgREST / Edge Functions) using short-lived user JWTs and strict RLS.
- **App API Role (`authenticated` / `anon`):**
  - Granted `SELECT, INSERT, UPDATE, DELETE` **only** on `public` tables governed by RLS policies.
  - **Explicitly denied** `DROP`, `ALTER`, `TRUNCATE`, `CREATE DATABASE`, `SUPERUSER`, and `EXECUTE` on internal trigger functions (`REVOKE EXECUTE ... FROM PUBLIC, anon, authenticated`).
- **Trusted Server Role (`service_role`):** Used **exclusively** inside server-side Supabase Edge Functions (`account-export`, `account-delete`) to generate signed storage URLs and cascade account deletions.
- **Read-Only Analytics Role (`analytics_reader`):** Separate read-only role (`SELECT` on anonymized aggregate views only, excluding `email`, `bio`, `notes.content_md`, and `pdf_documents`) for reporting/BI dashboards.
