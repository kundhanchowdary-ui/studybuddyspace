# Design System & UX Specification — Study Buddy (`studybuddyspace`)

> **Document Status:** Phase 4 — Agency-Grade Design System, UX Architecture & Finish Gate (Pre-Implementation)  
> **Date:** December 4, 2026  
> **Synthesized Using:** `agency-ux-researcher`, `agency-ux-architect`, `agency-ui-designer`, `agency-ui-finish-gate-reviewer`  
> **Approved Inputs:** [PRD.md](../01-project/PRD.md), [ARCHITECTURE.md](../02-architecture/ARCHITECTURE.md)  
> **Scope Rule:** Complete design contract, token CSS architecture, component specs, wireframe flows, usability validation, and finish gate. No frontend code modified in this phase.

---

## 0. Product Lens & Design Contract (`agency-ui-finish-gate-reviewer` + `agency-ux-researcher`)

### Product Lens

Self-studying Class 9–college students (`14–22`) open Study Buddy primarily between **8:00 PM and 2:00 AM** on a laptop beside a textbook or on a phone during a commute. Their highest-frequency daily loop is: **check today's planned chapter → open Note or PDF → get unblocked on a hard problem (via Socratic AI hints or same-chapter peers) → lock in a 25m Focus Sprint → review Flashcards/Mistakes.** Every pixel must optimize for **reading clarity, fast equation/PDF manipulation, and zero-friction transitions**—never decorative SaaS bloat.

### Forbidden Generic Defaults (Hard Guardrails)

To prevent Study Buddy from looking like a generic AI template or interchangeable SaaS dashboard:

- **NO decorative glassmorphism or giant gradient hero cards** on functional workspaces (`/notes`, `/pdfs`, `/planner`, `/solve`) where contrast and reading legibility matter most.
- **NO interchangeable 4-column stat-card walls** hiding the user's primary study work—today's active chapters, due flashcards, and scheduled blocks must be the first-read objects on `/dashboard`.
- **NO generic empty states** (`"No items found"`)—every empty state must provide a domain-specific 1-click starter action (e.g., `"Create Physics Formula Note"`, `"Upload PYQ PDF"`, `"Plan a 25m Sprint"`).
- **NO camera-on video grids or unrequested social feeds** competing with focus.
- **No `outline: none`** without a high-contrast `:focus-visible` ring, and **no sub-`16px` form inputs** that trigger mobile Safari auto-zoom.

### Screen-Level Design Contracts

| Screen                             | First-Read Object                            | Primary Action                                 | Density Decision                                       | Interaction Model                         |
| :--------------------------------- | :------------------------------------------- | :--------------------------------------------- | :----------------------------------------------------- | :---------------------------------------- |
| **`/dashboard`**                   | Today's Focus Hero & Curriculum Pill         | Jump into Notes+PDF, Planner, or Rooms         | **Balanced Mobile-First** (single-col phone, 2-col lg) | 3D Studio Tiles + Quick Launchers         |
| **`/notes` & `/share/note/:slug`** | Active Note Title, KaTeX & Attached PDFs     | Write / Attach PDF / Snip-to-Solve / Share     | **Compact Nav + Spacious Canvas** (`max-w-3xl` prose)  | Integrated Notes + PDF Tabs (`?tab=pdfs`) |
| **`/rooms`**                       | Active Classroom / Study Group & Live Chat   | Post Resource / Work / Poll / Chat / Check-In  | **Structured Workspace** (sidebar + detail tabs)       | Realtime Chat, Raise Hand & Progress Bars |
| **`/courses`**                     | Enrolled Courses & Module Progress           | Upload Course / Complete Module / Ask AI       | **Catalog + Reader Split**                             | Filterable Cards + Module Checklist       |
| **`/code`**                        | Interactive Code Cells / Visual Block Stack  | Run Python/JS / Transpile Blocks / AI Hint     | **Lab Workspace + Beginner Guide**                     | Colab Cells + Tactile Block Stacker       |
| **`/planner`**                     | Weekly Calendar Grid (Mon-Sun + Time Slots)  | Schedule Study Block / Launch Focus Sprint     | **Compact Calendar Grid / List Toggle**                | Day Columns + 1-Tap Sprint Launch         |
| **`/solve`**                       | Interpreted Question + Progressive Hints 1–5 | Reveal Next Hint / Save to Note                | **Spacious** (focused single column `max-w-3xl`)       | Socratic Hints + Puter.js Streaming       |
| **`/buddies`**                     | Active Chapter Struggle Cards                | **`Wave 👋 / Send Hint`** or Post Stuck Signal | **Balanced** (scannable pills for Subject/Chapter)     | Realtime Filtered Feed + Reply Sheet      |
| **`/focus`**                       | Countdown Timer (`tabular-nums`)             | Start / Pause 25m Sprint                       | **Spacious** (zero-distraction focus center)           | Single Focal Ring + Persistent Mini-Timer |
| **`/profile`**                     | Academic Profile, Avatar & Dynamic Settings  | Update Class/Stream/Course, Subjects & Privacy | **Split Profile Card + Settings Form**                 | Dynamic Curriculum Cascading + Export/Del |

---

## Section 1 — Design Direction (`agency-ui-designer` + `agency-ux-architect`)

- **Visual Style (Apple HIG + WWDC Motion):**
  - **Clean, minimal, purposeful aesthetic:** Content-first hierarchy where equations, PDFs, and notes take visual priority over chrome.
  - **Generous whitespace, subtle shadows, rounded corners:** `16px–24px` card padding, `1px` hairline borders (`#e2e8f0` / `#334155`), subtle layered elevation (`sm`/`md`/`lg`), and `8px–16px` radii.
  - **System Typography:** Native OS rendering (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, sans-serif`) for instant zero-CLS rendering, paired with `ui-monospace, "SF Mono", "Cascadia Code", monospace` (`font-variant-numeric: tabular-nums`) for timers and metrics.
  - **Fluid, Spring-Based Animations (WWDC Motion):**
    - _Responsive:_ Immediate tactile press (`scale(0.97)` in `< 100ms`) with spring release (`cubic-bezier(0.22, 1, 0.36, 1)`).
    - _Gesture-driven & interruptible:_ Bottom sheets, flashcard ratings, and PDF snip overlays track pointer drag and reverse smoothly mid-gesture.
  - **Editorial Light Studio Default (+ Dark Toggle):** Calm daylight-first canvas (`#f8f9fa`), crisp elevated white cards (`#ffffff`), refined royal indigo (`#4f46e5`), emerald (`#16a34a`), and amber (`#d97706`) tokens with optional Dark Mode toggle (`ThemeToggle`).
  - **Tactile 3D Studio Depth (`.studio-3d-card` / `.studio-3d-tile`):** Crisp multi-layer soft shadows (`0 1px 2px rgba(15,23,42,0.04)`, `0 12px 28px -10px rgba(79,70,229,0.09)`), subtle hover/tap lift, and fluid `clamp()` mobile-first sizing (`phone -> tablet -> laptop`).
  - **Reduced Motion Support:** `@media (prefers-reduced-motion: reduce)` disables spring translations/floats and falls back to `150ms` opacity fades.

---

## Section 2 — Design System Tokens (`agency-ux-architect` + `agency-ui-designer`)

### Color Palette

| Token                    | Role              | Light Mode | Dark Mode                      | Contrast / Usage Notes                                                      |
| :----------------------- | :---------------- | :--------- | :----------------------------- | :-------------------------------------------------------------------------- |
| `--color-primary`        | Primary (Blue)    | `#2563eb`  | `#2563eb` _(links: `#60a5fa`)_ | `#2563eb` + `#ffffff` = **5.17:1** (AA); `#60a5fa` on `#0f172a` = **7.4:1** |
| `--color-secondary`      | Secondary (Slate) | `#64748b`  | `#94a3b8`                      | Secondary buttons, muted icons, metadata                                    |
| `--color-success`        | Success (Green)   | `#16a34a`  | `#22c55e`                      | Completed sprints, synced status, mastery, active streak                    |
| `--color-warning`        | Warning (Amber)   | `#d97706`  | `#f59e0b`                      | Streak at risk, offline queue pending, AI quota notice                      |
| `--color-danger`         | Danger (Red)      | `#dc2626`  | `#ef4444`                      | Destructive actions, validation errors, report/block                        |
| `--color-bg`             | Background        | `#ffffff`  | `#0f172a`                      | App canvas background                                                       |
| `--color-surface`        | Surface           | `#f8fafc`  | `#1e293b`                      | Cards, sidebar, modals, input backgrounds                                   |
| `--color-text-primary`   | Text Primary      | `#111827`  | `#f1f5f9`                      | Headings, body copy, primary labels (**> 14:1** contrast)                   |
| `--color-text-secondary` | Text Secondary    | `#6b7280`  | `#94a3b8`                      | Captions, timestamps, placeholders (**> 4.8:1** contrast)                   |
| `--color-border`         | Hairline Border   | `#e2e8f0`  | `#334155`                      | Card outlines, dividers, input borders                                      |

### Typography, Spacing, Radius & Shadow Scales

| Category       | Token                                    | Value                                             | Usage                                                             |
| :------------- | :--------------------------------------- | :------------------------------------------------ | :---------------------------------------------------------------- |
| **Typography** | `h1`                                     | `32px` / `40px` line-height (`700`)               | Page titles (strictly one `<h1>` per page)                        |
| **Typography** | `h2`                                     | `24px` / `32px` line-height (`600`)               | Section headings, modal titles                                    |
| **Typography** | `h3`                                     | `20px` / `28px` line-height (`600`)               | Card group headers, sub-panels                                    |
| **Typography** | `body`                                   | `16px` / `24px` line-height (`400`)               | Body copy, note editor, form inputs (`>= 16px` prevents iOS zoom) |
| **Typography** | `small`                                  | `14px` / `20px` line-height (`400`/`500`)         | Labels, buttons, table cells                                      |
| **Typography** | `caption`                                | `12px` / `16px` line-height (`500`)               | Timestamps, tags, bottom-nav labels                               |
| **Spacing**    | `xs` / `sm` / `md` / `lg` / `xl` / `xxl` | `4px` / `8px` / `16px` / `24px` / `32px` / `48px` | Consistent `4px`-base spatial rhythm                              |
| **Radius**     | `sm` / `md` / `lg` / `xl` / `full`       | `4px` / `8px` / `12px` / `16px` / `9999px`        | Chips → Inputs → Cards/Modals → Hero/Sheets → Pills/Avatars       |
| **Shadows**    | `sm`                                     | `0 1px 2px 0 rgb(0 0 0 / 0.05)`                   | Subtle card lift, inputs, sticky headers                          |
| **Shadows**    | `md`                                     | `0 4px 6px -1px rgb(0 0 0 / 0.1)`                 | Elevated cards, dropdowns, floating mini-timer                    |
| **Shadows**    | `lg`                                     | `0 10px 15px -3px rgb(0 0 0 / 0.1)`               | Modals, toasts, `Ctrl+K` command palette                          |

### Developer-Ready CSS Foundation (`agency-ux-architect`)

```css
:root {
  --color-primary: #2563eb;
  --color-primary-hover: #1d4ed8;
  --color-secondary: #64748b;
  --color-success: #16a34a;
  --color-warning: #d97706;
  --color-danger: #dc2626;
  --color-bg: #ffffff;
  --color-surface: #f8fafc;
  --color-border: #e2e8f0;
  --color-text-primary: #111827;
  --color-text-secondary: #6b7280;

  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
  --font-mono: ui-monospace, "SF Mono", "Cascadia Code", monospace;

  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-xxl: 48px;

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-full: 9999px;

  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1);

  --spring-fast: 150ms cubic-bezier(0.22, 1, 0.36, 1);
  --spring-normal: 260ms cubic-bezier(0.22, 1, 0.36, 1);
  --z-sticky: 30;
  --z-nav: 40;
  --z-modal: 50;
  --z-toast: 60;
}

[data-theme="dark"] {
  --color-bg: #0f172a;
  --color-surface: #1e293b;
  --color-border: #334155;
  --color-text-primary: #f1f5f9;
  --color-text-secondary: #94a3b8;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --color-bg: #0f172a;
    --color-surface: #1e293b;
    --color-border: #334155;
    --color-text-primary: #f1f5f9;
    --color-text-secondary: #94a3b8;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Responsive Breakpoints & Layout Grid

- **Mobile (`< 640px`):** Single column, `16px` horizontal gutter, `64px` bottom thumb-zone nav + `env(safe-area-inset-bottom)`.
- **Tablet (`768px – 1023px`):** 2-column grids where appropriate, collapsible drawer for Notes/PDF thumbnails, stylus-friendly `44x44px` PDF tools.
- **Desktop (`>= 1024px`, max container `1280px`):** Fixed `240px` left sidebar rail, `24px` gutters, 2-pane split in `/notes` and `/pdfs`.

---

## Section 3 — Component Library (`agency-ui-designer`)

| Component                  | Variants                                                    | Sizing & Tokens                                                                                                                                                                         | States & Motion                                                                                                                                                                         | Accessibility Contract                                                                                                           |
| :------------------------- | :---------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| **Buttons**                | `primary`, `secondary`, `ghost`, `danger`, `icon`           | Min height `44px` (`icon`: `44x44px`), `md` or `full` radius, `small` (`14px`) semibold text                                                                                            | `default`, `hover` (darken/tint), `active` (`scale(0.97)` via `--spring-fast`), `focus-visible` (`2px #2563eb` ring), `disabled` (`opacity: 0.5`), `loading` (spinner preserving width) | Native `<button>`, `aria-label` on `icon` variant, `aria-busy="true"` when loading                                               |
| **Inputs**                 | `text`, `email`, `password`, `number`, `select`, `textarea` | Height `44px` (`textarea`: `>= 96px`), `16px` body font, `md` (`8px`) radius, `1px` `--color-border`                                                                                    | `default`, `focus` (`2px #2563eb` ring), `error` (`#dc2626` border + inline error), `disabled`. `password` has `44x44px` visibility toggle                                              | Visible `<label for="...">`, `aria-invalid`, `aria-describedby` pointing to error/helper                                         |
| **Cards**                  | `default`, `elevated`, `outlined`                           | `default`: `--color-surface` + `1px` border + `lg` (`12px`) + `sm` shadow.<br>`elevated`: `--color-bg`/`surface` + `xl` (`16px`) + `md` shadow.<br>`outlined`: `1px` border, `0` shadow | Interactive cards: `hover` (`translateY(-1px)`), `active` (`scale(0.985)`). Padding: `16px` mobile / `24px` desktop                                                                     | Semantic `<article>` or `<section>`; clickable card uses a single primary link/button inside (never nested interactive elements) |
| **Modals / Dialogs**       | Centered Dialog (Desktop), Bottom Sheet (Mobile)            | Desktop: `max-w-lg`, `xl` (`16px`) radius, `lg` shadow. Mobile: `rounded-t-2xl` + `36x4px` drag handle                                                                                  | Spring scale/slide-up entry (`--spring-normal`), swipe-down dismiss on mobile                                                                                                           | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus trap, `Esc` closes & restores focus                               |
| **Navigation**             | `top nav`, `bottom nav mobile`, `sidebar`                   | Sidebar: `240px` fixed. Top Nav: `56px` sticky. Mobile Bottom Nav: `64px` + safe-area (`<= 5` items + `More` sheet)                                                                     | Active item uses `--color-primary` tint/text + spring icon scale (`1.08`)                                                                                                               | `<nav aria-label="...">`, `aria-current="page"` on active route                                                                  |
| **Toasts / Notifications** | `info`, `success`, `warning`, `error`                       | `lg` (`12px`) radius, `lg` shadow, semantic left accent (`#16a34a` / `#d97706` / `#dc2626`)                                                                                             | Slide-in spring, `4s` auto-dismiss (pauses on hover/focus), swipe-to-dismiss                                                                                                            | `role="status"` + `aria-live="polite"` (`assertive` for critical errors)                                                         |
| **Skeletons**              | Text line, Card, Feed Row, PDF Page                         | `--color-border` pulse/shimmer, `md`/`lg` radius matching exact final dimensions (`CLS < 0.1`)                                                                                          | Subtle `1.5s` opacity pulse (static under `prefers-reduced-motion`)                                                                                                                     | `aria-hidden="true"` inside container with `aria-busy="true"`                                                                    |
| **Badges / Tags**          | Subject/Chapter Pill, Achievement Card                      | Pill: `full` radius, `caption` (`12px`), `4px 10px` padding. Achievement: `xl` card with locked (`grayscale`, `0.5` opacity) vs. unlocked (`#2563eb` ring)                              | Pop-in spring on newly unlocked badge                                                                                                                                                   | High-contrast text (`>= 4.5:1`); unlocked status announced via text, not color alone                                             |
| **Avatars**                | `sm` (`32px`), `md` (`40px`), `lg` (`80px`)                 | `full` circle, `2px` ring for active/online peers, `#2563eb` initials fallback                                                                                                          | Subtle fade-in on image load                                                                                                                                                            | Meaningful `alt="<Name>'s avatar"`                                                                                               |
| **Dropdowns**              | Context Menu, Filter Menu, `...` More                       | `lg` (`12px`) radius, `md` shadow, `1px` border; items `>= 44px` touch height, `md` radius                                                                                              | Spring scale from trigger origin                                                                                                                                                        | `role="menu"`, arrow-key navigation, `Esc` closes                                                                                |
| **Accordions**             | Solution Reveal (`/solve`), Subject Tree (`/notes`), FAQ    | `1px` border or surface card, `44px+` trigger header, `180deg` rotating chevron                                                                                                         | Smooth `200ms` height/opacity reveal                                                                                                                                                    | `<button aria-expanded="..." aria-controls="...">`                                                                               |

---

## Section 4 — User Flows (Wireframe Descriptions)

1. **Landing (`/`):**
   - _Layout:_ Sticky Top Header (`56px`: logo left, `"Sign in"` + theme toggle right) → Split Hero (`<h1>` value prop + `"Get started — free"` primary CTA & `"I'm stuck right now"` secondary CTA left; interactive product preview right) → Minimal Footer.
   - _States:_ Auth check skeleton; SSR renders immediately (`LCP < 2.5s`).
2. **Auth & Onboarding (`/auth`, `/onboarding`):**
   - _Layout:_ Centered elevated card (`max-w-md`). Google OAuth button → `"or"` divider → Sign In / Sign Up tabs (`email`, `password`, COPPA `>= 13` checkbox). Onboarding shows 3-step progress bar, `<h1>`, class/board/subject chips, and Back/Next sticky footer.
   - _States:_ Inline loading button; Zod field errors (`aria-live`); OAuth error toast.
3. **Home Dashboard (`/dashboard`):**
   - _Layout:_ AppShell (`240px` sidebar desktop / top bar + bottom nav mobile). First-read: Today's Planned Study Blocks + `"Continue studying"` Subject/Chapter cards, followed by Streak/XP/Focus compact strip, `"I'm stuck on a chapter"` CTA, and Quick Actions.
   - _States:_ Layout-matched skeletons; retry banner on network error; empty subjects prompts `"Add subjects in Profile"`.
4. **Organizable Notes & Public Share (`/notes`, `/share/note/:slug`):**
   - _Layout:_ Desktop 2-pane (`260px` Subject/Chapter tree + `max-w-3xl` TipTap/KaTeX editor + top action bar: `Sync status`, `Share`, `Export .md/.pdf`). Public share hides sidebar and shows `"Copy to My Notes"` primary CTA.
   - _States:_ Skeleton lines while loading; revoked share shows clean `404` card; empty chapter shows `"Create Note"` + starter templates (_Formula Sheet_, _Mistake Summary_).
5. **Interactive PDF Editor & Snip-to-Solve (`/pdfs`):**
   - _Layout:_ Top compact tool rail (`Highlight`, `Pen`, `Eraser`, `Text Note`, `Snip-to-Solve`, `Pages`, `Export`) → 90%-height scrollable PDF canvas → collapsible Page Thumbnail rail. Dragging `Snip-to-Solve` pops a floating bar: **`Ask AI Tutor` | `Save to Note` | `Post to Buddies`**.
   - _States:_ Per-page canvas skeleton; `> 25 MB` or encrypted PDF shows inline validation error; empty library shows drag-drop upload zone.
6. **Study Schedule & Exam Planner (`/planner`):**
   - _Layout:_ Top Header (`<h1>` + `Day / Week / Syllabus` segmented control + `"New Block"` CTA) → Exam Countdown strip → Time-blocked task list with 1-click **`Start Sprint`** button.
   - _States:_ Timeline skeletons; optimistic checkbox reverts with toast on error; empty day shows `"Schedule a 25m Sprint"` quick-add.
7. **Progressive-Hint AI Doubt Solver (`/solve`):**
   - _Layout:_ Single column (`max-w-3xl`): Input Card (Textarea + Image/PDF Snip preview + `Add Image` + `Solve`/`Stop`) → Streaming Response Card (1-line interpreted transcription + `"Edit"` button → **Hints 1–5** → collapsed **Step-by-Step Solution** & **Final Answer** Accordions → `Save to Note` / `Make Flashcard` / `Log Mistake`).
   - _States:_ Thinking skeleton before first streamed token; Puter.js quota/sign-in prompt offers `"Ask Chapter Buddies"` peer fallback; empty state shows 3 clickable STEM sample prompts.
8. **Chapter Struggle Feed (`/buddies`):**
   - _Layout:_ Header + `"I'm stuck right now"` Primary CTA + Collapsible Struggle Form + Subject/Chapter search + Realtime Feed Cards (`Wave 👋 / Send Hint`, `Mark Resolved`, `... Report/Block`).
   - _States:_ Feed skeletons; `"Reconnecting..."` indicator on WebSocket drop; empty filter suggests AI Doubt Solver.
9. **Pomodoro Focus Mode (`/focus`):**
   - _Layout:_ Centered Elevated Timer Card (`25m / 5m / 50m` segmented pill, `tabular-nums` SVG countdown ring, `Start/Pause` + `Reset`) + Subject/Chapter tag card. Docked mini-timer pill persists across routes.
   - _States:_ Offline completion queues to IndexedDB (`"XP will sync when online"`).
10. **Flashcards, Mistake Log, Badges & Profile (`/flashcards`, `/mistakes`, `/badges`, `/profile`):**
    - _Layout:_ Centered flip-card with `Again / Hard / Good / Easy` buttons (`Space` + `1–4` shortcuts); Badges grid; Profile stats + Settings (`Academic Profile`, `Theme: Light/Dark/System`, `Timer Defaults`, `Privacy`, `Export Data`, `Delete Account`, `Sign Out`).

---

## Section 5 — Mobile Feel (PWA / App-Like)

- **Tap Animations:** All interactive elements use `active:scale-[0.97]` (`--spring-fast`) for immediate physical feedback.
- **Bottom Navigation (Thumb Zone):** Fixed `64px` bar + `env(safe-area-inset-bottom)` with 5 primary thumb targets (`Home`, `Notes/PDFs`, `Solve`, `Buddies`, `Focus`) + `More` bottom sheet.
- **Pull-to-Refresh:** Enabled on `/dashboard`, `/buddies`, and `/planner` (`64px` pull threshold); disabled inside `/notes` and `/pdfs` to prevent interfering with ink drawing or scrolling.
- **Swipe Gestures:** Horizontal card swipe in `/flashcards` (`Again` / `Good`), swipe-down dismissal on mobile bottom sheets, left-edge swipe for `/notes` folder drawer.
- **Add to Home Screen (Manifest):** `manifest.webmanifest` with `display: "standalone"`, `start_url: "/dashboard"`, `theme_color: "#2563eb"`, `background_color: "#ffffff"`, and `192x192` / `512x512` maskable icons.
- **Status Bar Color:** `<meta name="theme-color">` adapting to Light (`#2563eb`) / Dark (`#0f172a`) + `apple-mobile-web-app-status-bar-style="black-translucent"`.
- **Splash Screen:** Manifest icons + `background_color` (Android/Chrome) and `180x180` `apple-touch-icon` / startup image (iOS Safari).
- **Viewport Meta Tag:** `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- **Touch Targets:** Minimum **`44x44px`** hit box on every button, icon, checkbox, and PDF tool (`>= 8px` gap between adjacent targets).
- **Prevent Zoom on Double-Tap:** Global `touch-action: manipulation;` on interactive elements and `>= 16px` font size on all `<input>` / `<textarea>` / `<select>` elements.

---

## Section 6 — Accessibility (WCAG 2.1 AA)

- **Color Contrast:** Minimum `4.5:1` for normal text and `3:1` for large text (`>= 24px`) and UI borders/icons in both Light and Dark modes.
- **Focus Visible Indicators:** Never strip focus outlines; enforce `:focus-visible` `2px solid #2563eb` with `2px` offset everywhere.
- **Keyboard Navigation:** Logical `Tab` order, `"Skip to main content"` first focusable link, `Ctrl/Cmd + K` search shortcut, `Esc` closes overlays, strict focus-trap inside open modals.
- **Screen Reader Labels:** Descriptive `aria-label` on all icon-only controls; `aria-labelledby` / `aria-describedby` on dialogs, cards, and inputs.
- **Alt Text:** Meaningful `alt` on all user avatars, mascot, and uploaded/cropped STEM images; `aria-hidden="true"` on decorative SVGs.
- **Form Labels:** Visible `<label for="...">` bound to every input (never placeholder-only forms).
- **Error Announcements:** `aria-live="polite"` for validation/sync status; `aria-live="assertive"` for blocking auth/upload errors.
- **Text Resize to 200%:** Relative `rem` sizing + `min-width: 0` + wrapping flex/grid layouts prevent clipping or horizontal scroll at `200%` zoom.
- **Landmarks:** Semantic `<header>`, `<nav>`, `<main id="main-content">`, `<aside>`, and `<footer>` on every page.

---

## Section 7 — SEO & Meta

- **Meta Title:** Unique, descriptive, `< 60` characters per route via TanStack Router `head()`.
- **Meta Description:** Unique, `< 160` characters per route.
- **Canonical URL:** Absolute self-referencing `<link rel="canonical">` on public indexable routes (`/`, `/share/note/:slug`); private routes emit `noindex, nofollow`.
- **Open Graph & Twitter Card Tags:** `og:title`, `og:description`, `og:type` (`website` / `article`), `og:url`, self-hosted `og:image` (`1200x630`), and `twitter:card="summary_large_image"`.
- **Schema Markup (JSON-LD):** `Organization` + `SoftwareApplication` (`EducationalApplication`) on `/`; `LearningResource` / `Article` on public `/share/note/:slug`.
- **`lang` Attribute:** `<html lang="en">` on root document.
- **One `<h1>` Per Page:** Verified on every route (`32px`).

---

## Section 8 — Performance Design

- **Loading Skeletons:** Layout-matched skeletons for all async data (zero blank white screens).
- **Lazy Loading (Intersection Observer):** `pdfjs-dist` renders visible PDF pages `+ 1` buffer via `IntersectionObserver`; images use `loading="lazy"`.
- **Pagination:** Cursor/range pagination (`20–30` items/page) across Notes, PDFs, Struggles, Mistakes, and Sessions.
- **Image Optimization:** WebP format, explicit `width`/`height` attributes, client-side resize/compress (`max 1600px`) before upload.
- **Font Self-Hosting:** Self-hosted KaTeX `.woff2` fonts (`font-display: swap`) + zero-download OS system UI fonts.
- **Code Splitting:** Automatic route splitting + `React.lazy()` for TipTap, `pdfjs-dist`/`pdf-lib`, and `katex`.
- **Core Web Vitals Targets:** `LCP < 2.5s`, `INP < 200ms`, `CLS < 0.1`.

---

## Section 9 — Offline Design

- **Offline Indicator UI:** Non-blocking top amber pill (`#d97706`): `"Offline mode — viewing cached notes & flashcards. Changes will sync automatically."` Network-only actions (`/solve`, `/buddies`) show clear `"Available when online"` state.
- **Queued Actions UI:** Top-bar sync badge (`"3 changes queued"`) opens a compact outbox popover showing pending Note edits, Focus sprints, and Flashcard reviews; auto-flushes FIFO on reconnect with `"All changes synced ✓"` or safe `"(Offline Conflict Copy)"` resolution.
- **Service Worker Cache Strategy (Workbox):**
  - **Cache-First:** App shell, JS/CSS bundles, PWA icons, self-hosted KaTeX fonts, `pdf.worker.js`.
  - **Stale-While-Revalidate + IndexedDB:** Opened Notes and due Flashcards.
  - **Network-First:** Auth, `/buddies` Realtime, `/solve` Puter.js AI stream, `/share/note/:slug`. _(All user-scoped IndexedDB & API caches purge on `signOut()`.)_

---

## Section 10 — Usability Testing & UI Finish Gate (`agency-ux-researcher` + `agency-ui-finish-gate-reviewer`)

### Usability Validation Protocol (First 10–15 Beta Students)

- **Task 1 (PDF Snip-to-Solve):** Open a 20-page PYQ PDF, highlight a formula, crop Q#4 with `Snip-to-Solve`, and reveal Hint 1 without spoiling the final answer. _Target: `< 45s`, `>= 90%` unassisted completion._
- **Task 2 (Notes + Share):** Create a KaTeX formula note under `Physics → Rotational Motion`, generate a share link, and verify read-only preview. _Target: `< 60s`, `0` lost edits._
- **Task 3 (Planner → Focus → Buddies):** Schedule a 25m block, launch Focus Sprint, and post/wave on a Chapter Struggle. _Target: `< 45s`, `>= 85%` completion._
- **Accessibility & Narrow-Screen Audit:** Complete Task 1–3 using keyboard-only (`Tab`/`Enter`/`Esc`) and at `390px` mobile width + `200%` text zoom.

### Pre-Ship UI Finish Gate (Hard PASS / HOLD Criteria)

Before any screen ships to production, verify at **Desktop (`1280x800`)** and **Mobile (`390x844`)**:

- [ ] **PASS Gate 1 (Product Legibility):** First-read object and primary action match Section 0's Design Contract without generic hero/card filler.
- [ ] **PASS Gate 2 (Token & Theme Fidelity):** All colors, radii, spacing, and typography match Section 2 tokens in both Light and Dark modes (`>= 4.5:1` contrast).
- [ ] **PASS Gate 3 (All 6 UI States):** Default, Loading (skeleton), Empty (domain CTA), Error (`aria-live`), Focus-visible (`#2563eb` ring), and Disabled states are implemented and verified.
- [ ] **PASS Gate 4 (Mobile & Touch):** `>= 44x44px` touch targets, `>= 16px` input font size, thumb-zone bottom nav, and zero horizontal overflow at `390px` or `200%` zoom.

---

## Implemented Design System Addendum (v1.1 — Editorial Light Studio)

- **Single Curated Theme (Editorial Light Studio):** Warm paper canvas (`--color-bg: oklch(0.982 0.003 250)`), crisp white cards (`#ffffff`) with `1px` hairline borders (`oklch(0.905 0.007 250)`), deep slate-charcoal ink (`oklch(0.19 0.018 258)`), and desaturated semantic ink accents (`--color-primary` Cobalt, `--accent-ai` Muted Iris, `--accent-teal` Pine-Teal, `--accent-streak` Warm Amber, `--accent-coral` Terracotta, `--accent-sky` Cerulean Slate) with zero AI neon blurs or 3D tilt cards.
- **Phone & Tablet First Interactive 3D Depth & Motion:** Fluid `clamp()` mobile-first headings, generous `360px+` & `768px+` touch spacing (`min-h-[44px]`), `.studio-3d-card` / `.studio-3d-tile` perspective lift & pressed spring mechanics (`tap-spring`, `animate-fade-up`, `animate-pop-spring`) with `prefers-reduced-motion` support, placing live momentum & interactive tiles at the top of `/dashboard` for mobile/tablet users.
- **New Workspace & Legal Trust Surfaces:** `/rooms` (Classrooms & Combined Study Groups with realtime chat, raise hand, progress bars, noticeboard, polls), `/courses` (Uploadable courses & module progress player), `/code` (Colab-style Python/JS notebooks + Visual Block Coding + Beginner Guide), plus public editorial Legal Center (`LegalDocumentLayout`, `SiteFooter`, native `<dialog>` `CookieConsentBanner` with unchecked optional consent toggles, `/about`, `/contact`, `/privacy`, `/terms`, `/cookies`, `/refunds`, `/disclaimer`) using `dialog:modal` scroll containment and self-hosted fonts only.
