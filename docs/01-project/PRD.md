# Product Requirements Document (PRD) — Study Buddy (`studybuddyspace`)

> **Document Status:** Phase 2 — Complete Product Requirements Specification (v1 Unified Workspace)  
> **Date:** December 2, 2026  
> **Scope Rule:** Complete replacement of prior PRD. Includes **100% of existing `studybuddyspace` features** (Auth, 3-step Onboarding, Dashboard, Buddy Struggle Feed & Wave, Progressive-Hint AI Doubt Solver, Pomodoro Focus Timer, XP/Streaks/Badges, Profile) **plus** the standout competitive upgrades (Organizable Shareable Notes, Interactive PDF Editor & Snip-to-Solve, Study Schedule & Exam Planner, Smart Flashcards & Mistake Log, Offline PWA). No code or visual design changes made in this phase.

---

## Competitive Feature Audit: What Is Useless vs. What Makes Study Buddy #1

To make **Study Buddy** the undisputed best-in-class workspace for self-studying students, we analyzed leading competitors (**RemNote, Knowt, Gizmo, Google NotebookLM, GoodNotes, Kami, Yeolpumta (YPT), StudyTogether, Focusmate, Brainly, and Gauth**) to separate distracting gimmickry from features that genuinely drive comprehension, consistency, and exam results.

### Features Eliminated or Redesigned (Useless / Counterproductive in Reality)

| Competitor Feature Pattern                                              | Why It Fails in Reality                                                                                                            | Study Buddy's Superior Replacement                                                                                                                                       |
| :---------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mandatory Camera-On Study Streams** _(StudyTogether, Focusmate)_      | Causes webcam anxiety for teens at home, consumes heavy mobile bandwidth, and pairs random global users studying unrelated topics. | **Zero-Camera Chapter Struggle Signals + Co-Focus Waves:** Instant peer connection filtered by exact `Subject + Chapter + Class/Board`.                                  |
| **Instant "Snap & Spoil" Answer Dumps** _(Gauth, Brainly, raw ChatGPT)_ | Encourages mindless copy-pasting; creates an illusion of competence that collapses in closed-book exams.                           | **Progressive Socratic AI Hints + Mistake Log:** Streams 3–5 guided hints before revealing the solution, with 1-click capture into Notes/Mistakes.                       |
| **Over-Engineered Graph & Schema Bloat** _(Notion, Obsidian, RemNote)_  | Students waste hours designing templates, nested databases, and plugins instead of revising chapters.                              | **Zero-Setup `Subject → Chapter → Notes & PDFs` Workspace:** Instant Markdown + KaTeX math editor with 1-click public sharing and `.md`/`.pdf` export.                   |
| **Passive AI Podcasts / Chat-Only PDFs** _(NotebookLM)_                 | Listening to summaries or chatting with PDFs feels productive without testing recall.                                              | **Active PDF Editor + Snip-to-Solve + Auto-Flashcards:** Annotate PDFs/PYQs, crop any question straight into AI hints, and turn highlights into spaced-repetition cards. |
| **Isolated Stopwatch Logs Without Planning** _(Yeolpumta)_              | Counting raw hours without tying them to syllabus deadlines, weak chapters, or revision schedules leads to busywork.               | **Integrated Schedule Planner + Chapter-Tagged Pomodoro + XP/Badges:** Every planned study block launches directly into a focus sprint tied to a real chapter goal.      |

### Why Students Switch to Study Buddy (Unified Competitive Edge)

1. **Zero-Friction Notes + Viral Sharing:** Clean `Subject → Chapter` organization, live KaTeX math, callout blocks (_Formula_, _Trap_, _Concept_), 1-click read-only public share links (`/share/note/:slug`), `"Copy to My Notes"` forking, and `.md`/`.pdf` export.
2. **Built-In PDF Editor & "Snip-to-Solve / Snip-to-Note":** Highlight textbooks/PYQs, draw freehand ink/shapes, add sticky text comments, reorder/rotate/delete pages, export annotated PDFs, and **drag-crop any question** directly into the AI Doubt Solver, Struggle Feed, or Chapter Notes.
3. **Closed-Loop Accountability & Execution:** Plan your week in the **Schedule Planner** → launch a **Chapter Pomodoro Sprint** → get unblocked via **Socratic AI Hints** or **Chapter Buddies** → lock in memory with **SM-2 Flashcards & Mistake Book** → earn **XP, Streaks, and Achievements**.

---

## Section 1 — Overview

| Field                        | Value                                                                                                                                                                                                                                                                |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Product name**             | Study Buddy (`studybuddyspace`)                                                                                                                                                                                                                                      |
| **One-sentence description** | An all-in-one study workspace that unites chapter-organized shareable notes, interactive PDF editing, progressive-hint AI tutoring, chapter-matched peer struggle signals, a study schedule planner, Pomodoro sprints, XP/badges, and spaced-repetition flashcards.  |
| **Target platform(s)**       | **Web** (Responsive Desktop + Tablet Stylus + Mobile Web PWA in v1; native iOS/Android evaluated post-v1)                                                                                                                                                            |
| **Target users**             | Self-studying students from **Class 9 to College Year 3+** across **CBSE, ICSE, State Boards, JEE, NEET, and University** streams                                                                                                                                    |
| **Problem being solved**     | Students lose hours switching between disconnected PDF readers, cluttered note apps, answer-spoiling AI chatbots, generic timers, and noisy group chats—causing broken focus, passive learning, poor planning, and late-night isolation when stuck on hard chapters. |
| **Value proposition**        | **Study Buddy gives students one cohesive home to plan their syllabus, annotate PDFs, organize and share crisp notes, get unstuck with Socratic AI hints or same-chapter peers, and stay consistent with Pomodoro sprints, streaks, and badges.**                    |

---

## Section 2 — Goals & Non-Goals (v1)

### Goals (Measurable)

1. **Multi-Pillar Study Loop Adoption:** Within 30 days of beta launch, **≥ 45%** of weekly active students use **≥ 2 core workflows** in the same week (e.g., Schedule/Focus Sprint + Notes/PDF annotation or AI Doubt Solve/Buddy Wave).
2. **Retention & Daily Habit Formation:** Achieve **≥ 25% Day-7 retention** and **≥ 12% Day-30 retention** among the first 500 onboarded students, with active users completing **≥ 3 Pomodoro sprints or planned study blocks per week**.
3. **Organic Sharing Virality:** Generate **≥ 15% of new signups** organically via shared `/share/note/:slug` links and peer study invites within 60 days of launch.

### Non-Goals (Explicitly Out of Scope for v1)

1. **No Live Video/Voice WebRTC Study Rooms:** No camera-on video streams, screen-sharing calls, or real-time audio lounges in v1 (high infrastructure cost, bandwidth overhead, and minor-safety moderation risk).
2. **No Unmoderated Open 1:1 / Group DM Chat:** No arbitrary direct messaging, off-topic channels, or meme feeds (prevents distraction and protects Class 9–12 minors; peer interaction uses structured struggle waves & chapter hints).
3. **No Native iOS / Android Apps or OS-Level App Blockers:** v1 ships as an installable Progressive Web App (PWA) with background-safe timer state rather than separate native mobile builds.
4. **Monetization Tiering (v1 Free Beta → v1.5 Pro Pass):**
   - **Free Tier (`$0`):** Pomodoro sprints, XP/streaks, Chapter Struggle Feed, Puter.js AI hints, public Note Share Links, starter notes/flashcards, and **browser-local PDF annotation/Snip-to-Solve** (zero cloud storage/egress cost for free users).
   - **Study Buddy Pro (`₹99/mo` India · `$4.99/mo` Global):** Unlocks Cloud PDF Vault (`2–5 GB` multi-device sync), unlimited notes & SM-2 flashcards, offline multi-device sync, and exam mastery analytics.
5. **No B2B School / Coaching LMS Admin Portals:** No institutional teacher dashboards, grading tools, or ERP integrations in v1.
6. **No Simultaneous Multi-Cursor CRDT Co-Editing:** Notes support **public read-only share links + 1-click "Copy to My Notes"** rather than Google-Docs-style live concurrent cursor editing.

---

## Section 3 — User Stories

Every existing feature and newly integrated capability is represented below:

| ID        | User Role             | Story                                                                                                                                                                                                                          | Acceptance Criteria                                                                                                                                                                                                                                                                                                                                            | Priority   |
| :-------- | :-------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------- |
| **US-01** | Visitor / New Student | As a new student visiting the landing page, I want to preview Study Buddy's core loop and sign up via Google or email, so that I can set up my profile in under 60 seconds.                                                    | 1. Landing page (`/`) highlights core features with mascot and clear sign-in/get-started CTAs.<br>2. Email/password signup & Google OAuth work via Supabase Auth.<br>3. 3-step `/onboarding` captures `display_name`, `class_level`, `board`, `subjects` (`>= 1`), `current_chapter`, and auto-detected `timezone`.                                            | **Must**   |
| **US-02** | Returning Student     | As a returning student, I want a home dashboard summarizing my level, XP, streak, focus hours, active chapters, today's schedule, and live stuck peers, so that I can jump straight into studying.                             | 1. `/dashboard` displays greeting, Level/XP bar, Streak, Total XP, Focus hours, and live platform counts (`activeBuddies`, `todayStruggles`).<br>2. Prominent `"I'm stuck on a chapter"` CTA links to `/buddies`.<br>3. Quick actions link to Notes, PDFs, Planner, Solve, Focus, Buddies, and Badges.                                                         | **Must**   |
| **US-03** | Stuck Student (Peers) | As a student stuck on a tough chapter, I want to post a struggle signal and wave/exchange structured hints with peers studying the same chapter, so that I never grind alone.                                                  | 1. `/buddies` displays live Realtime `struggles` feed filterable by subject/chapter/board.<br>2. User can submit `"I'm stuck right now"` (`subject`, `chapter`, `message`, optional PDF snip).<br>3. Clicking **`Wave 👋 / Send Hint`** persists a `struggle_responses` record and notifies the author; author can mark struggle `resolved`.                   | **Must**   |
| **US-04** | Stuck Student (AI)    | As a student stuck on a problem late at night, I want an AI tutor that streams progressive hints from text, photo, or PDF crops before showing the final answer, so that I learn instead of copying.                           | 1. `/solve` accepts text, image upload (`<= 6 MB`), or PDF crop (`Snip-to-Solve`).<br>2. Edge Function verifies user JWT, enforces daily rate limits, and streams SSE Markdown + KaTeX (`Hints 1–5` before collapsible `Step-by-step solution` & `Final answer`).<br>3. 1-click **"Save to Note"** and **"Add to Mistake Log"** buttons persist the output.    | **Must**   |
| **US-05** | Focused Student       | As a student building daily study discipline, I want a chapter-tagged Pomodoro timer with customizable intervals and persistent background countdown, so that I finish focus sprints and earn XP/streaks.                      | 1. `/focus` supports `25m/5m` default plus customizable `50m/10m` presets with SVG progress ring and subject/chapter tags.<br>2. Mini-timer persists across route navigation and reloads.<br>3. Completing a sprint logs `focus_sessions`, awards XP (`2 XP/min`), updates timezone-accurate `current_streak`/`longest_streak`, and checks badge unlocks.      | **Must**   |
| **US-06** | Goal-Driven Student   | As a student preparing for exams, I want a study schedule planner with daily time-blocks, exam countdowns, and syllabus checklists, so that I know what chapter to study next and never miss deadlines.                        | 1. `/planner` provides daily/weekly schedule blocks, exam countdown cards, and per-subject chapter completion checkboxes.<br>2. User can create/edit/reschedule/complete study blocks.<br>3. Any planned block has a 1-click **"Start Focus Sprint"** button that opens `/focus` pre-filled with that subject & chapter.                                       | **Must**   |
| **US-07** | Note-Taking Student   | As a student organizing revision material, I want to write, organize, search, and export rich notes with math equations and callout blocks, so that all my formulas and summaries stay tidy.                                   | 1. `/notes` organizes notes under `Subject → Chapter → Note` with tags and full-text search.<br>2. Rich editor supports Markdown shortcuts, live KaTeX (`$...$`/`$$...$$`), checklists, image/PDF-snip embeds, and callouts (_Formula_, _Mistake_, _Concept_).<br>3. Autosaves within `1.5s` and exports cleanly to `.md` or `.pdf`.                           | **Must**   |
| **US-08** | Collaborative Student | As a student helping classmates, I want to share any note via a public read-only link and let peers duplicate it into their workspace, so that sharing revision sheets takes one click.                                        | 1. Toggle `Share publicly` creates `/share/note/:slug`.<br>2. Unauthenticated viewers can read formatted notes & math; disabling share immediately returns `404`.<br>3. Authenticated viewers can click **"Copy to My Notes"** to clone it into their own subject folder.                                                                                      | **Must**   |
| **US-09** | PDF-Heavy Student     | As a student working through textbooks, PYQs, and slides, I want to upload, highlight, ink-draw, add text notes to, reorder, and export PDFs—and crop questions straight to AI/Notes, so that I don't need separate PDF tools. | 1. `/pdfs` accepts uploads up to `25 MB` organized by Subject/Chapter.<br>2. Supports text highlighting, freehand pen/eraser, shapes, sticky text boxes, page bookmark/rotate/reorder/delete, and flattened annotated PDF export.<br>3. **"Snip-to-Solve / Snip-to-Note"** rectangle tool sends cropped regions directly to `/solve`, `/notes`, or `/buddies`. | **Must**   |
| **US-10** | Exam-Revision Student | As a student preparing for tests, I want to turn highlights and solved doubts into spaced-repetition flashcards and track mistakes in a Mistake Book, so that I retain concepts long-term.                                     | 1. `/flashcards` schedules reviews with SM-2 (`Again / Hard / Good / Easy`).<br>2. 1-click **"Make Flashcard"** works from Notes, PDF highlights, and AI Doubt Solver.<br>3. `/mistakes` tracks unresolved vs. mastered problems grouped by chapter.                                                                                                           | **Should** |
| **US-11** | Motivated Student     | As a student tracking my consistency, I want to view my total XP, current/best streaks, level, and unlocked achievement badges, so that staying consistent feels rewarding.                                                    | 1. `/badges` displays Total XP, Current Streak, Best Streak, Level, and the complete badge grid (`First Sprint`, `Focus Rookie`, `Deep Diver`, `Study Warrior`, `Buddy Finder`, `Night Owl`, `Early Bird`, `Chapter Champion`, plus Note Sharer & Recall Master).<br>2. All badge unlocks are evaluated and persisted reliably on qualifying actions.          | **Must**   |
| **US-12** | Mobile / Account User | As a student managing my account or studying offline, I want to edit my profile/subjects/privacy, export my data, delete my account, and access cached notes/timers offline, so that I stay in control anywhere.               | 1. `/profile` & Settings allow editing profile/subjects/timezone/timer defaults, hiding from buddy feed, exporting workspace (`.zip`/`.md`), deleting account, and signing out.<br>2. PWA Service Worker + IndexedDB caches opened notes, flashcards, and offline focus/note mutations for auto-sync when online.                                              | **Should** |

---

## Section 4 — User Flows

### Flow 1 — Onboarding / Signup

- **Entry point:** Landing page (`/`) CTA (`"Get started — free"` / `"I'm stuck right now"` / `"Sign in"`) or shared note CTA (`"Copy to My Notes"`).
- **Steps:**
  1. User navigates to `/auth` and chooses **Continue with Google** or **Email + Password Sign Up**.
  2. Supabase Auth creates account; DB trigger `handle_new_user()` initializes `profiles` (`onboarded = false`).
  3. Redirected to `/onboarding` (Step 1: Display Name & auto-detected IANA Timezone → Step 2: Class/Year & Board/Stream → Step 3: Select Subjects + optional Current Chapter).
  4. User clicks **"Let's go! 🚀"** → updates `profiles`, inserts `user_subjects`, seeds starter Subject folders in Notes/Planner, and sets `onboarded = true`.
- **Exit point:** Redirects to `/dashboard` (or returns to `/share/note/:slug` if originating from a share link).
- **Decision points:**
  - Existing user with `onboarded = true` bypasses `/onboarding` straight to `/dashboard`.
  - Unauthenticated access to protected routes redirects to `/auth?redirect=<target>`.
- **Error states:**
  - Invalid email or `< 6` char password → inline Zod error before request.
  - Duplicate account / OAuth failure → clear toast with `"Sign in instead"` or retry option.
  - Unverified email → prompt with resend verification option.

### Flow 2 — Core Action (Unified Study Loop)

- **Entry point:** `/dashboard` (via Subject card, Today's Planned Block, `"I'm stuck"` banner, or quick actions).
- **Steps:**
  1. **Plan & Start Focus:** Student checks `/planner` (or dashboard schedule widget), picks today's study block (e.g., _Physics — Rotational Motion, 6:00 PM_), and clicks **"Start Focus Sprint"** → launches `/focus` (or persistent mini-timer) tagged to that Subject/Chapter.
  2. **Study Notes & PDFs:** Student opens `/pdfs` (e.g., _HC Verma / PYQ PDF_) or `/notes`, highlights key derivations, draws ink annotations, or writes KaTeX formula notes.
  3. **Get Unstuck (AI + Peers):** On a tough question in the PDF, student drags **"Snip-to-Solve"** → `/solve` streams **Hints 1–5** without spoiling the answer; if still blocked, clicks **"Ask Chapter Buddies"** → posts pre-filled signal to `/buddies`, where same-chapter peers **`Wave 👋`** or send structured hint replies.
  4. **Capture & Lock In:** Student clicks **"Save to Note"**, **"Log Mistake"**, or **"Make Flashcard"**; on timer completion, `focus_sessions` logs minutes, awards XP, updates timezone-accurate streak, checks badge unlocks (`/badges`), and marks the planner block complete.
- **Exit point:** Updated Dashboard stats, synced Notes/PDF annotations, updated Planner progress, and queued Flashcards.
- **Decision points:**
  - Peers online on same chapter → structured peer hint / co-focus wave.
  - No peers online → Socratic AI Tutor + personal Notes/Flashcards prevent any dead-end.
- **Error states:**
  - User's Puter.js AI quota reached → clear prompt to sign into Puter (zero API key needed) or shortcut to `/buddies` peer feed.
  - PDF `> 25 MB` or encrypted/corrupt → pre-upload validation error with clear explanation.

### Flow 3 — Settings / Account

- **Entry point:** Sidebar / Bottom Nav → `/profile` → **Settings / Edit Profile & Subjects**.
- **Steps:**
  1. User views profile stats (Level, XP, Streak, Focus hours, Badges link) and opens Settings sections: **Academic Profile**, **Pomodoro & Planner Defaults**, **Notifications & Privacy**, **Data & Account**.
  2. User modifies `display_name`, `class_level`, `board`, `subjects`, `timezone`, default timer lengths (`25/5` or `50/10`), or `"Appear on Live Buddy Feed"` toggle.
  3. Changes validate via Zod and save to `profiles` / `user_subjects`.
  4. Optional: User clicks **"Export Workspace"** (`.zip` of Markdown notes + flashcards + planner JSON), **"Sign out"**, or **"Delete Account"** (requires typed confirmation modal → cascades all rows & storage objects).
- **Exit point:** Updated preferences apply immediately across Dashboard, Focus, Planner, and Buddies.
- **Error states:** Save failure rolls back optimistic state with error toast; removing all subjects is blocked by validation (`>= 1` subject required).

### Flow 4 — Error / Edge Case

- **Scenario A — Network drops mid-note edit, mid-PDF annotation, or mid-Pomodoro:**
  - Service worker + `navigator.onLine` listener triggers subtle `"Offline — saving locally"` pill → Note drafts, Pomodoro completion logs, and flashcard reviews persist in IndexedDB outbox → Auto-syncs when reconnected (preserving a conflict copy if server note is newer).
- **Scenario B — AI OCR misreads handwritten math or cropped PDF diagram:**
  - Solver renders its 1-line interpreted question first → User clicks **"Edit transcription / Re-crop"** to fix LaTeX/text immediately.
- **Scenario C — Spam or inappropriate content on `/buddies`:**
  - User clicks **`...` → Report / Block** on any struggle card or hint reply → Immediately hides from reporter's feed and auto-hides globally after threshold (`>= 3` reports).

---

## Section 5 — Functional Requirements

| ID        | Description                                                                                                                                                                                                                                                                                      | Priority   | Acceptance Criteria                                                                                                                                                        | Dependencies                                                             |
| :-------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| **FR-01** | **Auth & 3-Step Onboarding:** Email/password & Google OAuth login, persistent sessions, protected route guards, and 3-step profile/board/subject/timezone onboarding.                                                                                                                            | **Must**   | Unauthenticated requests redirect to `/auth`; `handle_new_user()` creates `profiles`; onboarding populates `user_subjects` and marks `onboarded = true`.                   | Supabase Auth, `profiles`, `user_subjects`                               |
| **FR-02** | **Dashboard Hub:** Personalized greeting, mascot, Level/XP progress, Streak/XP/Focus stats, `"I'm stuck"` pulse card, today's Planner blocks, due Flashcards count, active Chapters, and live platform counters.                                                                                 | **Must**   | Loads all summary widgets cleanly with skeletons; updates XP/streak immediately after sessions; links directly to every core module.                                       | `FR-01`, `FR-06`, `FR-07`, `FR-08`                                       |
| **FR-03** | **Organizable Rich Notes (`Subject → Chapter → Note`):** Create, edit, organize, tag, pin, archive, and delete notes with Markdown, live KaTeX math, checklists, image/PDF-snip embeds, and callout blocks.                                                                                      | **Must**   | Autosaves within `1.5s`; supports nested chapter grouping per subject; sanitizes rendered HTML/Markdown against XSS.                                                       | TipTap/ProseMirror, KaTeX, `notes` table, Supabase Storage               |
| **FR-04** | **Note Sharing & Export:** Public read-only share links (`/share/note/:slug`), 1-click `"Copy to My Notes"` duplication, and `.md`/`.pdf` download export.                                                                                                                                       | **Must**   | Toggling sharing off revokes public link immediately (`404`); public view renders read-only without login; copy clones note cleanly for signed-in users.                   | `FR-03`, `notes.is_public`, RLS policy                                   |
| **FR-05** | **PDF Viewer, Editor & Snip-to-Solve:** Upload PDFs (`<= 25 MB`), view pages, highlight text, freehand draw/erase, add shapes & sticky text notes, bookmark/rotate/reorder/delete pages, export annotated PDF, and drag-crop regions (`Snip-to-Solve / Snip-to-Note`).                           | **Must**   | Annotations persist per `(pdf_id, page_number)`; flattened PDF export preserves ink/text/highlights; cropped image transfers cleanly to `/solve`, `/notes`, or `/buddies`. | `pdfjs-dist`, `pdf-lib`, Canvas API, Supabase Storage, `pdf_annotations` |
| **FR-06** | **Pomodoro Focus Mode & Persistent Mini-Timer:** Configurable focus/break presets (`25/5`, `50/10`, custom), SVG ring timer, subject/chapter tagging, background-accurate countdown, and XP/streak RPC logging.                                                                                  | **Must**   | Timer survives tab switching & reload via timestamp persistence; server-validated RPC logs `focus_sessions` (+2 XP/min) and computes timezone-aware `current_streak`.      | `FR-01`, `focus_sessions`, Postgres RPC                                  |
| **FR-07** | **Study Schedule & Exam Planner:** Daily/weekly time-blocked calendar, exam countdowns, subject/chapter syllabus checklist, task statuses (`planned`, `in_progress`, `done`), and 1-click `"Start Focus Sprint"` launch.                                                                         | **Must**   | CRUD operations on `study_blocks` & `exams` persist in Postgres; launching sprint from a block pre-fills `/focus` subject/chapter and marks block done on completion.      | `FR-01`, `FR-06`, `study_blocks`, `exams` tables                         |
| **FR-08** | **Chapter Struggle Feed & Peer Help (`/buddies`):** Live Realtime struggle board, search/filter by subject/chapter/board, post struggle signal (with optional PDF snip), persisted **`Wave 👋` / Structured Hint Reply**, and `resolved` toggle + Report/Block moderation.                       | **Must**   | Realtime updates `< 2s`; Wave/Hint persists in `struggle_responses` and triggers notification; no unmoderated open DM chat; Report/Block hides abusive posts.              | `FR-01`, Supabase Realtime, `struggles`, `struggle_responses`            |
| **FR-09** | **Progressive-Hint AI Doubt Solver (`/solve`):** Zero-key client-side streaming tutor via Puter.js (`puter.ai.chat`) supporting text, image upload (`<= 6 MB`), and PDF snips; outputs 3–5 Socratic hints before collapsible solution + final answer; 1-click save to Notes/Flashcards/Mistakes. | **Must**   | Runs under each student's own Puter session/quota with zero server API keys; allows stopping stream and editing OCR transcription.                                         | `FR-01`, `FR-05`, Puter.js SDK                                           |
| **FR-10** | **Achievements & Badges (`/badges`):** Progress summary (Total XP, Current Streak, Best Streak, Level) + complete badge catalog (`First Sprint`, `Focus Rookie`, `Deep Diver`, `Study Warrior`, `Buddy Finder`, `Night Owl`, `Early Bird`, `Chapter Champion`, `Note Sharer`, `Recall Master`).  | **Must**   | All badge criteria evaluate via server/DB triggers or verified RPCs (closing currently unimplemented badges) and show unlock timestamps & toast alerts.                    | `FR-01`, `FR-06`, `FR-08`, `user_badges`                                 |
| **FR-11** | **Smart Flashcards (SM-2) & Mistake Book:** 1-click card creation from Notes, PDFs, or AI Solver; daily spaced-repetition review queue; Chapter Mistake Log tracking unresolved vs. mastered errors.                                                                                             | **Should** | SM-2 scheduler updates `interval`, `ease_factor`, and `next_review_at`; Mistake Log filters by subject/chapter and status.                                                 | `FR-03`, `FR-05`, `FR-09`, `flashcards`, `mistakes`                      |
| **FR-12** | **Global Search & Listing (`Ctrl/Cmd + K`):** Instant search across Notes, PDFs, Planner blocks, Flashcards, and Buddy Struggles with subject/tag filters.                                                                                                                                       | **Must**   | Postgres `tsvector` GIN indexes + debounced client query return results in `< 200ms`.                                                                                      | Postgres FTS, `FR-03`, `FR-05`, `FR-07`, `FR-08`                         |
| **FR-13** | **In-App Notifications:** Realtime notification center & badge counter for Buddy Waves/Hints, upcoming scheduled study blocks, streak-at-risk reminders, and due flashcards.                                                                                                                     | **Should** | Updates via Supabase Realtime; supports mark-read, mark-all-read, and per-type mute toggles in Settings.                                                                   | `notifications` table, Realtime                                          |
| **FR-14** | **Profile, Settings & Data Portability (`/profile`):** Edit academic profile/subjects/timezone, privacy visibility toggle, workspace export (`.zip`/`.md`/`.json`), sign out, and permanent account deletion.                                                                                    | **Must**   | Privacy toggle hides user from peer feeds; export bundles all user notes/flashcards/planner items; account delete cascades DB & Storage data.                              | `FR-01`, Supabase Storage                                                |
| **FR-15** | **Offline Mode & Sync Queue (PWA):** Service worker caches app shell, opened notes, and due flashcards; IndexedDB queues offline note edits, flashcard reviews, and focus completions for automatic sync on reconnect.                                                                           | **Should** | Works offline for reading/editing cached notes, reviewing cards, and running Pomodoro; reconciles queue cleanly upon network recovery.                                     | Vite PWA / Workbox, IndexedDB                                            |

---

## Section 6 — Non-Functional Requirements

| Category          | Requirement                     | Target                                                                                                                                                             |
| :---------------- | :------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Performance**   | Page load time                  | `< 3s` (cold load on 4G connection)                                                                                                                                |
| **Performance**   | LCP (Largest Contentful Paint)  | `< 2.5s`                                                                                                                                                           |
| **Performance**   | INP (Interaction to Next Paint) | `< 200ms`                                                                                                                                                          |
| **Performance**   | CLS (Cumulative Layout Shift)   | `< 0.1`                                                                                                                                                            |
| **Security**      | OWASP Top 10 baseline           | **Met** (RLS enforced on every table, JWT-verified Edge Functions with rate limits, Zod validation, sanitized Markdown/HTML, private signed Storage URLs for PDFs) |
| **Accessibility** | WCAG 2.1 AA                     | **Met** (full keyboard navigation including `Ctrl+K` search & editor, ARIA labels on icon-only controls, `>= 4.5:1` contrast, visible focus states)                |
| **Offline**       | Service worker                  | **Implemented** (Workbox PWA caching app shell, recent notes, flashcards, and background sync outbox)                                                              |
| **Compatibility** | Browsers / devices              | Latest 2 versions of Chrome, Edge, Safari, Firefox; responsive Desktop (`>= 1024px`), Tablet (`768px–1023px`, touch/stylus PDF annotation), Mobile (`>= 360px`)    |
| **SEO**           | One H1 per page                 | **All pages** (strict single semantic `<h1>` per route)                                                                                                            |
| **SEO**           | Meta title + description        | **All pages** (unique `<title>` and `<meta name="description">` via TanStack Router `head()`, including public `/share/note/:slug` pages)                          |
| **UX**            | Loading skeletons               | **All async content** (dashboard stats, notes tree, PDF pages, buddy feed, planner calendar, flashcard deck)                                                       |
| **UX**            | Tap animations                  | **All interactive elements** (subtle spring/scale micro-interactions on buttons, cards, badges, and timer controls, respecting `prefers-reduced-motion`)           |

---

## Section 7 — Tech Stack (Provisional)

Includes exact versions grounded in the repository alongside **explicit justification for why each technology is used at its specific layer**:

| Layer                   | Technology                                                                                                          | Version                                                                     | Why It Is Used for This Layer                                                                                                                                                                                                                                                                                                         |
| :---------------------- | :------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Frontend**            | React + TanStack Start + TanStack Router + TypeScript                                                               | React `19.2.0`, TanStack Start `1.167.14`, Router `1.168.0`, TS `5.8.3`     | Already integrated in repo; TanStack Start provides SSR for fast `< 2.5s` LCP and SEO on `/` & public `/share/note/:slug` links, while TanStack Router gives type-safe file routing & search params across the multi-tool workspace.                                                                                                  |
| **Styling**             | Tailwind CSS + shadcn/ui (Radix Primitives) + Lucide Icons                                                          | Tailwind CSS `4.2.1`, `lucide-react` `0.575.0`                              | Delivers rapid, consistent glassmorphic UI with accessible Radix primitives (Dialogs, Tabs, Popovers, Select) out of the box, keeping bundle size small and WCAG 2.1 AA compliance high.                                                                                                                                              |
| **Rich Notes & Math**   | TipTap (ProseMirror) + `react-markdown` + `remark-math` + `rehype-katex`                                            | TipTap `2.x` (provisional), `katex` `0.16.45`, `react-markdown` `10.1.0`    | TipTap offers extensible block/slash editing (callouts, checklists, images) + Markdown shortcuts without Notion-level complexity, while KaTeX renders STEM formulas cleanly at 60fps in Notes, Solver, and Flashcards.                                                                                                                |
| **PDF Viewer & Editor** | `pdfjs-dist` + `pdf-lib` + HTML5 Canvas/SVG                                                                         | `pdfjs-dist` `4.x` (provisional), `pdf-lib` `1.17.x` (provisional)          | `pdfjs-dist` is Mozilla's battle-tested client-side PDF renderer with text-selection coordinates for highlights and region cropping (`Snip-to-Solve`), while `pdf-lib` modifies pages (rotate/reorder/delete) and flattens annotations for export entirely in-browser without expensive server PDF workers.                           |
| **State Management**    | TanStack Query + React Context + IndexedDB (`idb`) + Zod                                                            | `@tanstack/react-query` `5.83.0`, `zod` `3.24.2`, `idb` `8.x` (provisional) | TanStack Query handles caching, optimistic updates, and stale-while-revalidate server state; `idb` stores offline notes/flashcards/outbox mutations reliably beyond `localStorage` limits; Zod enforces shared client/server input validation.                                                                                        |
| **Backend / API**       | Supabase PostgREST + Postgres RPCs + Realtime + Edge Functions (Account Export/Delete) + Puter.js (`puter.ai.chat`) | Supabase Edge Runtime (Deno `2.x`), Puter.js v2                             | PostgREST/RPCs handle relational CRUD & XP/streaks; Puter.js runs multimodal Socratic AI hints directly from the browser under each user's own Puter quota—requiring **zero server-side AI API keys** and **$0 developer AI cost**.                                                                                                   |
| **Database & Storage**  | Supabase PostgreSQL (RLS + `tsvector` FTS + Realtime) + Supabase Storage                                            | PostgreSQL `15+` (`@supabase/supabase-js` `2.105.1`)                        | Relational Postgres models structured hierarchies (`subjects → chapters → notes/pdfs/blocks/flashcards`), enforces row-level security (RLS) at the DB layer, powers `< 200ms` full-text search via GIN indexes, pushes live `/buddies` & notification updates via Realtime, and stores binary PDFs/images in private Storage buckets. |
| **Authentication**      | Supabase Auth (Email/Password + Google OAuth)                                                                       | `@supabase/supabase-js` `2.105.1`                                           | Native integration with Postgres RLS (`auth.uid()`), built-in Google OAuth & email verification, and zero custom session/token security boilerplate.                                                                                                                                                                                  |
| **Offline / PWA**       | `vite-plugin-pwa` (Workbox)                                                                                         | `0.21.x` (provisional)                                                      | Automates Service Worker generation inside Vite so the app shell, assets, and cached study materials load reliably offline or on flaky hostel/commute networks.                                                                                                                                                                       |
| **Hosting (Frontend)**  | Cloudflare Workers (via `@cloudflare/vite-plugin` & Wrangler)                                                       | `@cloudflare/vite-plugin` `1.25.5`, `vite` `7.3.1`                          | Already configured in `wrangler.jsonc`; executes TanStack Start SSR globally at the edge with near-zero cold starts, `< 3s` load times, and a generous free tier.                                                                                                                                                                     |
| **Hosting (Backend)**   | Supabase Cloud                                                                                                      | Supabase Managed                                                            | Managed Postgres, Auth, Realtime, Edge Functions, and S3-backed Storage eliminates DevOps overhead for a small product team.                                                                                                                                                                                                          |
| **CI/CD**               | GitHub Actions                                                                                                      | GitHub Actions                                                              | Runs automated `eslint`, `tsc --noEmit`, Vitest, Playwright E2E, and `vite build` gates on every PR before deploying to Cloudflare Workers and Supabase.                                                                                                                                                                              |
| **Monitoring**          | Sentry + Cloudflare Web Analytics + PostHog                                                                         | Sentry `8.x` / PostHog JS (provisional)                                     | Sentry captures client React & Edge Function exceptions (`< 0.5%` target); Cloudflare tracks edge latency/uptime; PostHog measures signup, multi-pillar loop, sharing K-factor, and Day-7/Day-30 retention funnels.                                                                                                                   |

---

## Section 8 — Project Structure

```text
studybuddyspace/
├── docs/
│   ├── 01-project/       # IDEA_VALIDATION.md, PRD.md, roadmap, changelog
│   ├── 02-architecture/  # Architecture overview, tech stack ADRs, DB schema & RLS, API contracts, AI/PDF/storage integrations
│   ├── 03-design/        # Design system tokens, user flow diagrams, component specs (Notes, PDF Editor, Planner, Focus)
│   ├── 04-legal/         # Privacy policy, Terms of Service, cookie notice, minor-safety policy, copyright/DMCA PDF disclaimers
│   ├── 05-security/      # Security policy, RLS & JWT matrix, rate-limiting specs, moderation & incident response
│   ├── 06-privacy/       # Data inventory (PII, PDFs, notes), retention/deletion workflows, vendor register (Supabase, Cloudflare, Google)
│   ├── 07-development/   # Local dev setup, testing strategy, CI/CD pipeline docs, coding standards
│   └── 08-operations/    # Support playbook, release checklist, backup/maintenance & recovery runbooks
├── src/
│   ├── components/       # UI primitives (ui/*), AppShell, Mascot, NoteEditor, PdfAnnotator, MiniTimer, PlannerCalendar
│   ├── pages/            # Feature screen containers & shared route views (complementing TanStack file routes in src/routes/)
│   ├── hooks/            # Custom hooks (usePomodoro, useOfflineSync, useNoteAutosave, usePdfAnnotations, useSearchPalette)
│   ├── utils/            # Pure utilities (SM-2 scheduler, KaTeX/Markdown sanitizers, PDF crop/export helpers, timezone streak math)
│   ├── services/         # Typed Supabase & Edge Function clients (notesService, pdfService, plannerService, buddiesService, solveService, focusService)
│   ├── types/            # Shared TypeScript interfaces, Zod schemas, and Supabase DB types
│   └── config/           # Subject/board catalogs, badge definitions, timer presets, daily AI/storage quotas, feature flags
├── supabase/             # SQL migrations, RLS policies, Postgres RPCs (XP, streak, badges, search), and Edge Functions (account-export, account-delete)
├── tests/
│   ├── unit/             # Vitest unit tests (SM-2 intervals, streak timezone math, Zod schemas, badge evaluators)
│   ├── integration/      # Integration tests (Supabase RLS & services, Puter.js AI wrapper, IndexedDB offline sync)
│   └── e2e/              # Playwright E2E suites (Auth/Onboarding, Notes+Share, PDF Snip-to-Solve, Planner->Focus, Buddies Wave, Badges)
├── .env.example          # Safe template of required environment variables (no secret values)
└── .gitignore            # Git ignore rules (.env, node_modules, dist, build outputs)
```

---

## Section 9 — Success Metrics (KPIs)

| KPI                            | Target                                                                                                     | How Measured                                                                                                                   |
| :----------------------------- | :--------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| **Signup conversion**          | `>= 35%` landing-to-onboarded; `>= 50%` from shared `/share/note/:slug` links                              | Funnel analytics: Landing/Share CTA → Auth complete → `profiles.onboarded = true` (PostHog + Postgres)                         |
| **Core action completion**     | `>= 65%` complete `>= 1` core action on Day 0; `>= 45%` weekly active multi-pillar (`>= 2` features) usage | Event telemetry (`note_saved`, `pdf_annotated`, `planner_block_done`, `doubt_solved`, `focus_completed`, `struggle_responded`) |
| **Retention (Day 7 / Day 30)** | **Day 7:** `>= 25%` · **Day 30:** `>= 12%`                                                                 | Weekly signup cohort retention in PostHog + active `focus_sessions` / `notes` / `planner` DB activity                          |
| **Note Sharing Virality**      | `>= 15%` of WAU share `>= 1` note link/month; `K-factor >= 0.25`                                           | `note_shared` events and signups attributed to `/share/note/:slug` referrer                                                    |
| **Lighthouse score**           | `>= 90` Performance, `>= 95` Accessibility, `>= 95` Best Practices, `>= 95` SEO                            | Automated Lighthouse CI on production preview URLs across `/`, `/share/note/:slug`, and authenticated shells                   |
| **Error rate**                 | `< 0.5%` client unhandled JS errors; `< 1%` Edge Function / API 5xx rate                                   | Sentry exception rate + Cloudflare Workers & Supabase Edge Function status telemetry                                           |
| **Uptime**                     | `>= 99.9%` monthly availability                                                                            | External uptime monitor (BetterStack / Cloudflare Health Checks) polling `/` and health endpoint every 60s                     |

---

## Section 10 — Launch Checklist (Pre-Populated)

- [ ] PRD approved by stakeholders
- [x] Architecture gated
- [x] Design system complete
- [x] Database schema locked & migrated
- [x] API design locked
- [x] Auth implemented (Email/Password + Google OAuth + COPPA Age Gate)
- [x] Security hardening complete

---

## Section 11 — Implemented Release Addendum (v1.1)

| Capability | Route / Surface | Notes |
| :--------- | :-------------- | :---- |
| **Curriculum-Adaptive Onboarding & In-Page Settings** | `/onboarding`, `/profile` | Dynamic **Class 9–10**, **Class 11–12 Streams (MPC, BiPC, MEC, CEC, HEC, Commerce, Arts)**, and **College Courses with full names (CSE, IT, AI & ML, DS, ECE, EEE, MECH, CIVIL, MBBS, B.Com, BBA, etc.)**, target exam, daily hours, Pomodoro preset, custom subjects, and avatar upload. |
| **Unified Notes & Inline PDFs Workspace** | `/notes` (`/pdfs` redirects to `/notes?tab=pdfs`) | Markdown + KaTeX editor, **AI Summary & AI Cards (Puter.js)**, public sharing, plus **inline PDF attachment & viewer inside individual notes** and workspace PDF annotation + Snip-to-Solve. |
| **Weekly Calendar Grid Planner** | `/planner` | Mon–Sun Calendar Grid (`Morning / Afternoon / Evening / Night` slots) + List View with 1-tap Focus Sprint launch. |
| **Classrooms & Combined Study Groups** | `/rooms` | Creator-admin rooms (`classroom` / `group`), invite codes (`join_room_by_code`), **Realtime Group Chat** (`room_messages`), Zoom/Teachmint-style **Raise Hand**, live session URL, daily **Attendance Check-in**, shared **Notes, Works, Resources & Projects**, per-member **Completion Percentage Bar**, polls, and admin deletion. |
| **Courses & Module Player** | `/courses` | Publish/upload multi-module courses (`courses`, `course_enrollments`) with lesson completion %, safe lecture links, notes, and Puter.js AI lesson explainer. |
| **Code Practice & Block Lab (Colab-Style)** | `/code` | Multi-cell **Python 3 (Pyodide WebAssembly)** and **sandboxed Web Worker JavaScript** notebooks, **Visual Block Coding** (Events, Variables, Lists, Loops, Logic, Functions, Output) with live code generation, **Beginner's Guide & Starter Templates**, Puter.js AI code review, notebook deletion, and sharing into Classrooms/Groups. |
- [ ] Legal pages published
- [ ] Testing gate passed
- [ ] Deployment pipeline ready
