# Idea Validation — Study Buddy (`studybuddyspace`)

> **Document Status:** Phase 1 — Idea Validation (Pre-MVP Polish & Beta Launch)  
> **Date:** December 2, 2026  
> **Scope Rule:** Validation & strategic alignment based on the current `studybuddyspace` prototype. No code modified during this phase.

---

## Section 1 — Problem Statement

- **Who has the problem:** Self-studying high school and early college students (specifically **Class 9–12, JEE/NEET aspirants, and College Years 1–3** across CBSE, ICSE, State Boards, and university streams) who study independently at home without immediate access to a teacher or study group.
- **What the problem is:**
  - **Pain point:** When students hit a conceptual wall mid-chapter (e.g., _Trigonometry identities_, _Rotational Motion_, or _Organic Chemistry mechanisms_), they lose momentum, open distracting social apps or AI chatbots, copy-paste a final answer without understanding it, or quit the study session altogether.
  - **Current workaround:** Posting screenshots in chaotic Telegram/Discord/WhatsApp groups and waiting hours for a reply, watching 40-minute YouTube one-shots for a 2-minute blocker, using AI solvers (ChatGPT, Gauth) that spoil the final answer immediately, or joining camera-on global Zoom rooms (Study Together) where nobody is studying their specific chapter.
  - **Cost of inaction:** Wasted study hours, false confidence from passive answer-copying (leading to exam failure), broken daily study consistency, and high study burnout/isolation.
- **Where it happens:** At home or in a hostel/dorm desk between **8:00 PM and 2:00 AM** (peak solo homework and exam-prep hours), primarily on a laptop browser or phone beside a textbook/notebook.
- **Why it matters:**
  - **Impact:** Directly determines exam readiness, conceptual retention, and daily study completion.
  - **Urgency:** Peak anxiety occurs daily during homework deadlines and spikes sharply 4–8 weeks before board, semester, and competitive exams (JEE/NEET).
  - **Frequency:** Happens **3–5 times per week** (often multiple times within a single 1–2 hour evening study block).
- **Root cause (not symptoms):** Self-study breaks down because **two separate needs happen at the exact same moment—accountability and conceptual unblocking—yet existing tools split them apart and remove productive friction.** Focus timers lack subject/chapter context and social presence; Q&A/AI tools solve the _prompt_ by spoiling the answer rather than scaffolding the _student's_ thinking with peer solidarity on the exact same chapter.

---

## Section 2 — Target User Persona

- **Name and role:** **Aarav Sharma**, 17, Class 11 Science Student (CBSE + JEE/NEET aspirant) living in a Tier-1/Tier-2 Indian city, attending school/coaching by day and grinding solo problem sets at night.
- **Goals and motivations:**
  - Finish 2–3 daily textbook/DPP chapters without doomscrolling.
  - Actually _understand_ how to solve tricky Physics and Maths problems instead of memorizing solutions.
  - Maintain a visible daily study streak so exam prep feels like measurable progress rather than an endless grind.
- **Pain points and frustrations:**
  - Gets stuck on a single problem at 11:15 PM, opens WhatsApp/Telegram to ask friends, gets pulled into memes, and loses 45 minutes.
  - Finds camera-on video study rooms (StudyStream / Focusmate) awkward, bandwidth-heavy, or too noisy/distracting for Indian home environments.
  - ChatGPT and Brainly/Gauth give him the answer immediately, which tricks him into thinking he understands until he blanks out on a mock test.
- **Current solutions they use:**
  - **Yeolpumta (YPT)** or **Forest** for tracking focus hours.
  - **Telegram / Discord** study channels (e.g., `r/JEENEETards` Discord) for finding peers.
  - **ChatGPT / Gauth / Doubtnut / Brainly** for instant homework solutions.
- **Where they hang out online/offline:**
  - **Online:** Reddit (`r/JEENEETards`, `r/CBSE`, `r/IndianAcademia`, `r/GetStudying`), Telegram exam-prep channels, Discord study servers, YouTube study-with-me streams, Instagram studygram reels.
  - **Offline:** School classrooms, coaching centers (Allen, PW Vidyapeeth, Aakash, local tuition batches), public/coaching libraries.
- **What they currently pay for similar solutions:**
  - **₹0 – ₹300/month ($0 – $4/month)** for digital study utilities (most rely on free tiers of YPT, ChatGPT, and YouTube, while families spend ₹2,000–₹10,000+/month on offline coaching or PW/Unacademy batches). Willingness to pay out of pocket as a student is **very low** unless proven indispensable before exams or bundled into low-cost micro-tiers (₹49–₹199/month).

---

## Section 3 — First 100 Users

- **Where to find them:**
  - **Reddit:** `r/JEENEETards`, `r/CBSE`, `r/ICSE`, `r/Indian_Academia`, `r/GetStudying`, `r/HomeworkHelp`.
  - **Discord & Telegram:** Active study-with-me servers (e.g., Study Together Discord, Indian JEE/NEET Telegram groups, B.Tech Year 1/2 coding & semester prep groups).
  - **Offline / Local Campus:** Partnering with 2–3 local coaching batches or college first-year WhatsApp groups where students already share chapter doubts at night.
- **How to reach them:**
  - **Method:** Direct, high-empathy posts sharing a specific problem ("Tired of ChatGPT spoiling answers & dead Telegram study groups?") + 1-on-1 DMs to students actively posting _"I'm stuck on [chapter]"_ or _"Looking for a CBSE/JEE study partner"_ threads. Focus on **one narrow cohort first** (e.g., Class 11–12 CBSE/JEE Physics & Maths) so live struggle matching feels active rather than empty.
  - **Outreach message template:**
    > _"Hey [Name] — saw your post about looking for a study buddy for [Subject/Chapter]. Most focus apps just give you a silent timer, and AI tools just dump the final answer. I built a free web app called **Study Buddy** where you ping what chapter you're stuck on to match with peers grinding the same topic, plus an AI tutor that gives progressive hints instead of spoilers and a 25m XP focus sprint. We're onboarding our first 100 Class 11–12/JEE testers this week—want early access to try it for tonight's study session and tell me what sucks?"_
- **What incentive to offer:**
  - **Founding 100 Badge + Lifetime Free Pro Perks:** Exclusive `"Founding Buddy"` profile badge, unlimited AI Doubt Solver hints during exam season, and priority voting on the next 3 features built.
  - **Cohort Accountability:** Curated evening "Chapter Grind Windows" (e.g., 9:00 PM – 11:00 PM IST) so early adopters always see live peers online.
- **How to get feedback:**
  - **In-app 1-click micro-prompt** after completing 2 focus sessions or 1 AI solve ("Did the hints actually help you solve it? Yes / No + 1-line note").
  - **15-minute Discord/WhatsApp voice interviews** with the first 15–20 active users who return on Day 3+ (and churned users who sign up but never complete a session).
  - **Funnel analytics:** Track Onboarding → First Struggle Signal / AI Solve → First Completed 25m Sprint → Day-7 Retention.

---

## Section 4 — Value Proposition

> **"For self-studying Class 9–college students who lose momentum and procrastinate when stuck alone on tough chapters, Study Buddy is a focused study companion that combines chapter-matched peer struggle signals, progressive-hint AI tutoring, and gamified 25-minute focus sprints. Unlike camera-heavy study rooms like StudyStream or answer-dumping solvers like Brainly and Gauth, we keep you unblocked without spoiling the learning and pair accountability directly to the exact chapter you're grinding."**

---

## Section 5 — MVP Scope (v1)

To prevent feature bloat and ensure every piece reinforces the core loop (**Get Unstuck → Focus → Build Habit**), v1 is strictly capped at **3 core features**:

| #     | Feature                                             | User Story                                                                                                                                                                                             | Acceptance Criteria (Testable Conditions)                                                                                                                                                                                                                                                                                                                                                           | Why It's in MVP                                                                                                                    |
| :---- | :-------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| **1** | **Chapter Struggle Signal & Peer Wave/Match**       | As a student stuck on a specific chapter, I want to post my subject/chapter struggle signal and connect with peers studying the same topic so that I don't feel isolated and can get unstuck together. | 1. Authenticated user can post a struggle with `subject`, `chapter`, and optional `message` (validated via Zod).<br>2. Live feed filters by subject/chapter and updates via Supabase Realtime.<br>3. Clicking **"Wave / Help"** on another student's signal triggers a real persisted connection/response (replacing the current no-op UI button) and lets the author mark the struggle `resolved`. | Directly addresses the core differentiation—chapter-level peer solidarity without awkward live video cameras.                      |
| **2** | **Progressive-Hint AI Doubt Solver (Text + Image)** | As a student stuck on a problem, I want an AI tutor that gives me 3–5 progressive hints before showing the full step-by-step solution so that I actually learn how to solve it myself.                 | 1. Authenticated user submits a text question and/or image (`<= 6 MB`).<br>2. Client invokes Puter.js (`puter.ai.chat`) under the student's own user-scoped Puter session/quota—requiring zero server API keys.<br>3. Response streams cleanly with clearly separated **Hints 1–5** rendered in Markdown + KaTeX math _before_ the collapsible/trailing step-by-step solution & final answer.       | Solves the immediate "I'm stuck at 11 PM" blocker when no peer is available, while fixing the answer-spoiling flaw of competitors. |
| **3** | **Chapter-Tagged Focus Sprint & Streak Tracker**    | As a student trying to build daily consistency, I want to run a 25-minute Pomodoro focus timer tagged to my current chapter and earn XP/streaks so that I finish my study blocks consistently.         | 1. User can start, pause, and reset a 25m focus / 5m break timer with optional subject & chapter tags.<br>2. Completing a 25m focus session inserts a `focus_sessions` record, increments `xp` (+50 XP), `level`, `total_focus_minutes`, and updates `current_streak` / `longest_streak` accurately in `profiles`.<br>3. Streak logic handles daily rollover cleanly and persists across refreshes. | Converts unblocked moments into completed study sessions and drives Day-1 → Day-7 retention via streaks.                           |

---

## Section 6 — Out of Scope (v1)

The following features are **explicitly excluded from v1** to protect speed-to-validation and avoid building a bloated, unfocused platform:

- **Live Video, Voice, or Screen-Share Study Rooms:** No WebRTC/LiveKit camera rooms or audio lounges (high infra cost, moderation risk, and social friction).
- **Open Real-Time 1:1 / Group Chat Messenger:** No general-purpose DMs, media sharing, or meme feeds (prevents distraction and safety/moderation liability for minors in Class 9–12).
- **Full Badges Catalog & Public Leaderboards:** Defer expanding the 8-badge grid, global leaderboards, or complex gamification economies beyond core XP and daily streaks.
- **AI Notes, Flashcards, Quiz Generators, & Mock Test/PYQ Suites:** Do not build an all-in-one "AI Academic OS" like StudyVerse; stay focused on _unblocking + focus_.
- **Native iOS / Android Mobile Apps & Phone App-Blocker:** No React Native/Flutter builds or OS-level app blocking permissions in v1; ship responsive mobile-friendly web first.
- **Paid Subscriptions, Payment Gateways, & Referral Economies:** No Stripe/Razorpay checkout or paid tiers until at least 100 active users validate repeat weekly usage.
- **Multi-Board Curriculum Trees & Teacher/Parent Dashboards:** Use lightweight subject/chapter tags rather than maintaining full NCERT/JEE/University syllabus databases or B2B school portals.

---

## Section 7 — Platform & Tech Direction

- **Platform:** **Responsive Web Application (Desktop + Mobile Web)** first. Students typically solve problems at a desk with a laptop or check quick hints/timers on mobile Safari/Chrome without needing an App Store install barrier during beta.
- **Provisional Tech Stack (grounded in existing repo & justified for v1):**
  - **Frontend & SSR Framework:** **TanStack Start + React 19 + TypeScript + Tailwind CSS + shadcn/ui** — already scaffolded in the repository; provides fast file-based routing, type-safe search params, and modern responsive UI without rewrite overhead.
  - **Math & Doubt Rendering:** **`react-markdown` + `remark-math` + `rehype-katex`** — essential for rendering physics/math equations cleanly in the AI Doubt Solver.
  - **Backend, Auth, DB & Realtime:** **Supabase (PostgreSQL + Row Level Security + Auth + Realtime + Edge Functions)** — already integrated (`profiles`, `user_subjects`, `struggles`, `focus_sessions`, `user_badges` migrations exist); handles Google/email auth, live struggle feed subscriptions, and SQL XP/streak triggers with zero dedicated backend maintenance.
  - **AI Inference:** **Puter.js (`puter.ai.chat`)** client-side User-Pays AI SDK — fast multimodal (text + handwritten photo) streaming with zero server-side API keys and per-user isolated quotas.
  - **Edge Hosting:** **Cloudflare Workers** (`@cloudflare/vite-plugin` + `wrangler.jsonc`) — low-latency global edge deployment with generous free tier.
- **Time Estimate to Build MVP (v1 Polish from Current Prototype):**
  - **1.5 – 2 weeks (approx. 35–50 engineering hours)** for one developer, because core UI routes, Supabase schema, auth, and Pomodoro timer already exist. Remaining v1 work:
    - Wire up the **"Wave / Help"** peer response flow in `/buddies` + struggle resolution UI (~1–2 days).
    - Replace the server-key `solve-doubt` Edge Function with **Puter.js (`puter.ai.chat`)** streaming + progressive hint reveal UX (~1 day).
    - Fix streak timezone edge cases (`CURRENT_DATE` UTC vs. student local timezone), clean up onboarding/profile chapter updates, and harden RLS policies (~1–2 days).
    - End-to-end QA, mobile responsiveness fixes, and deploying to production for the first 100 users (~2–3 days).
- **Cost Estimate (MVP / First 100–500 Users per Month):**
  - **Cloudflare Workers:** **$0/month** (Free tier: 100,000 requests/day).
  - **Supabase:** **$0/month** on Free tier during 100-user beta (up to 50,000 MAUs, 500 MB DB); **$25/month** on Pro once always-on/higher realtime connections or automated backups are needed.
  - **AI Inference (Puter.js):** **$0/month** to the developer (each student runs on their own Puter session/quota under the User-Pays model; zero API key required).
  - **Domain & Tooling:** **~$10 – $15/year** for custom domain (`studybuddy.space` / `.in`); **$0** dev tooling.
  - **Total MVP Monthly Burn:** **$0 – $25/month**.

---

## Section 8 — Competitive Analysis

| Competitor & URL                                                  | Strengths                                                                                                                 | Weaknesses                                                                                                                                  | Pricing                                                                              | My Differentiation (Why Users Switch)                                                                                                                           |
| :---------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Yeolpumta (YPT)**<br>https://www.yeolpumta.com                  | Massive adoption among exam-prep students (JEE/NEET/UPSC); granular subject timers, study groups, and mobile app blocker. | Cluttered UI; zero AI doubt-solving; groups only show _hours studied_, not _who is stuck on the same chapter right now_.                    | Free (ad-supported); optional in-app purchases & Premium (~$2.99–$4.99/mo).          | **Actionable unblocking:** Study Buddy pairs focus sprints with _chapter-level struggle matching_ and Socratic AI hints—not just passive stopwatch comparisons. |
| **Study Together / StudyStream**<br>https://www.studytogether.com | Huge 24/7 live virtual study rooms; strong "library" body-doubling atmosphere; free core access.                          | High social friction (camera-on pressure, bandwidth issues); random global matching with no alignment to CBSE/JEE/college chapters.         | Freemium (free core rooms & timers; paid tiers for advanced AI tools).               | **Zero-camera, curriculum-specific focus:** No awkward webcams—students match purely around the _exact subject and chapter_ they are grinding.                  |
| **Focusmate**<br>https://www.focusmate.com                        | Gold-standard 1-on-1 scheduled accountability; proven anti-procrastination loop.                                          | Skewed toward remote adults/freelancers; requires scheduling 25–75m video calls; awkward for teenagers & quick late-night homework sprints. | Free (3 sessions/week); Plus ~$8/month billed annually.                              | **Instant & student-native:** No calendar booking or video calls; instant struggle signals + AI hints + XP/streaks designed for Class 9–college students.       |
| **Brainly**<br>https://brainly.in                                 | Huge indexed Q&A database; strong SEO for school textbook questions; peer + expert answers.                               | Slow for fresh/niche doubts; aggressive paywalls/ads in free tier; encourages passive answer-copying with no focus tracking.                | Free (ad/limit-gated); Brainly Plus ~$2–$4/month (regional pricing).                 | **Learn, don't copy, and stay focused:** Progressive 3–5 hint AI unblocking prevents answer-spoiling and links directly into a 25m focus sprint.                |
| **Gauth (Gauthmath)**<br>https://www.gauthmath.com                | Fast photo-to-solution UX; strong math/STEM step-by-step rendering; live tutor upsell.                                    | Purely transactional "homework cheat" tool; zero peer community, zero focus timer, zero daily habit/streak loop.                            | Free trial (limited daily solves); Gauth PLUS subscription for unlimited AI/experts. | **Habit + peer solidarity over cheating:** Combines photo doubt-unblocking (hints first) with chapter peers and daily XP streaks so students retain concepts.   |

---

## Section 9 — Risk Assessment

- **Technical Risks (Can we build it?)**
  - **Puter Auth Friction on Quota Exhaustion:** Using Puter.js means zero server API keys and zero developer AI bills, but when a student exceeds Puter's free guest limit, Puter prompts them to sign into a Puter account (separate from Google login).
    - _Mitigation:_ Communicate clearly in `/solve` that AI hints run on their personal Puter quota (no API key needed) and offer Chapter Buddies (`/buddies`) as a free peer fallback.
  - **Broken Peer Connection Loop ("Wave" Dead-End):** Currently, `src/routes/buddies.tsx` renders a `Wave 👋` button with no backend persistence or notification flow, leaving peer matching incomplete.
    - _Mitigation:_ Add a lightweight `struggle_responses` (or structured nudge/hint reply) table with RLS and realtime notifications before inviting beta users, so every struggle signal leads to an actual interaction.
  - **Streak Timezone & Gamification Exploitation:** `award_focus_xp()` uses database `CURRENT_DATE` (UTC), which can break streaks at midnight UTC for IST/local students, and `focus_sessions` trusts client-inserted `duration_minutes`/`xp_earned`.
    - _Mitigation:_ Move XP calculation server-side (via RPC or trigger deriving XP from validated session bounds) and accept/store the user's IANA timezone or local study date cleanly.
  - **OCR / Diagram Hallucinations in STEM Images:** Handwritten math, circuit diagrams, or messy notebook photos can cause Gemini 2.5 Flash to misread variables and generate confident-sounding wrong hints.
    - _Mitigation:_ Display the AI's 1-line interpretation of the question first (already part of `SYSTEM_PROMPT`) and add a 1-click _"Misread my image / Re-read"_ feedback option.

- **Market Risks (Will they use & adopt it?)**
  - **Cold-Start / Empty Room Problem (Highest Risk):** If a student clicks _"I'm stuck on Rotational Motion"_ at 11:30 PM and sees 0 peers online, the social value proposition collapses immediately.
    - _Mitigation:_ Seed the first 100 users into **one tight niche** (e.g., Class 11–12 CBSE/JEE Maths & Physics) and organize scheduled **evening study windows (8–11 PM IST)**, while ensuring the **AI Doubt Solver** provides immediate solo value even when peers are offline.
  - **AI Chatbot Substitution ("Why not just use ChatGPT for free?"):** Students already have free access to ChatGPT, Gemini, and Perplexity, which have zero switching cost.
    - _Mitigation:_ Win on **workflow integration**, not raw LLM IQ—one tap from _"I'm stuck"_ → progressive non-spoiler hints → immediate 25m focus sprint → streak/buddy accountability, which generic chat interfaces do not provide.
  - **Teen Privacy & Safety Liability:** Connecting Class 9–12 minors on an open `struggles` feed (currently `profiles` and `struggles` have `USING (true)` public select policies) risks spam, harassment, or PII exposure.
    - _Mitigation:_ Restrict `profiles` / `struggles` reads to authenticated users only (`auth.role() = 'authenticated'`), omit email/personal identifiers from public cards, add a 1-click **Report / Block** action, and avoid open DM chat in v1.

- **Financial Risks (Can we afford it?)**
  - **AI Infrastructure Cost vs. Low Student Willingness to Pay:** Indian school/college students rarely pay for SaaS subscriptions.
    - _Mitigation:_ By using Puter.js (`User-Pays` model), AI inference costs the developer **$0/month**, while solo Pomodoro + peer struggle matching remain near-$0 on Supabase/Cloudflare free tiers.
  - **Unclear Monetization Path Beyond 1,000 Users:** Competing in B2C EdTech without monetization risks running out of runway before product-market fit.
    - _Mitigation:_ Validate retention first (free beta); once D7 retention proves sticky, test low-friction micro-passes (e.g., **₹49–₹99/month "Exam Sprint Pass"** for unlimited AI hints + analytics during board/JEE months) or B2B partnerships with coaching institutes.

---

## Section 10 — Go/No-Go Decision

### **Decision: CONDITIONAL GO (Proceed to 2-Week MVP Polish & 100-User Cohort Beta)**

#### Reasoning

1. **Real, high-frequency pain point:** Solo evening study breakdown among Class 9–college students is universal, frequent (3–5x/week), and emotionally acute before exams.
2. **Low build cost & high execution leverage:** ~70% of the v1 technical surface (`TanStack Start`, `Supabase` schema/auth/realtime, `Pomodoro` XP loop, and `/solve` UI) is already built in the repository. Switching AI inference to Puter.js keeps burn near **$0–$25/month**.
3. **Clear conceptual wedge—if focused:** Combining _chapter-level struggle solidarity_ + _non-spoiler progressive AI hints_ + _25m XP sprints_ differentiates Study Buddy from pure timers (YPT), pure camera rooms (StudyStream), and pure answer-dumpers (Brainly/Gauth).

#### Mandatory Conditions Before Public Launch (Must Fix First)

1. **Close the Peer Loop:** Make the `"Wave 👋"` action in `/buddies` functional (persisted response/nudge + resolution state) so matching isn't a dead button.
2. **Switch AI Solver to Zero-Key Puter.js & Harden RLS:** Remove server-side AI API keys by migrating `/solve` to Puter.js (`puter.ai.chat`), and restrict public `SELECT` RLS policies on `profiles` and `struggles` to authenticated users.
3. **Narrow the Launch Niche:** Launch the first 100 users into **one dense segment** (e.g., Class 11–12 CBSE/JEE Maths & Physics) rather than all of Class 9–College globally, to defeat the cold-start problem.

#### Explicit No-Go / Pivot Criteria (After 100-User Beta, Day 14 Checkpoint)

Stop or pivot the current concept if **any** of the following occur after onboarding 100 target students:

- **< 15% Day-7 retention** among users who completed onboarding.
- **< 20% of active users use more than one core pillar** (e.g., students only spam the AI solver once and never run a Focus Sprint or post/respond to a Struggle Signal—which indicates we built a generic ChatGPT wrapper with no habit moat).
- **Zero organic peer matches/responses** during peak 8–11 PM study hours despite active seeding (which indicates students prefer solo AI + YouTube over peer chapter matching, requiring a pivot to an AI Socratic Focus Companion instead of a social matching network).
