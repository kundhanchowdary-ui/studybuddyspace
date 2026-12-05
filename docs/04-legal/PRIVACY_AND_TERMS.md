# Legal, Privacy & Terms Summary — Study Buddy

> Last updated: 2026-12-05

## 1. Eligibility & Age Gate

- Minimum age for independent account creation is **13 years** (enforced at signup in `/auth` via birth month/year check and 24-hour browser block cookie `sb_age_lock`).
- Users under 13 are blocked from registering without verifiable parental consent.

## 2. Terms of Service Highlights

- Educational study aid only: Study Buddy provides revision tools, flashcards, collaborative study groups, and code practice sandboxes; outputs from AI tutoring (Puter.js) may occasionally contain mistakes and should be verified against official textbooks or syllabi.
- Academic integrity: Classrooms and Study Groups must not be used to distribute copyrighted exam keys, pirated books, or harassment. Creators/Admins may delete inappropriate posts or remove members; users can report or mute Buddy Match struggles.

## 3. Privacy Rights (GDPR / DPDP / CCPA Aligned)

- **Right to Export:** Users can export all profile, subject, note, flashcard, and planner data as JSON from `/profile` -> _Account_ -> _Export my data (JSON)_.
- **Right to Erasure:** Users can permanently delete their account and associated cloud rows via `/profile` -> _Account_ -> _Delete account_ (`POST /api/account/delete`), which also wipes local IndexedDB caches and encryption keys.
- **No Unconsented Marketing:** Marketing emails/updates require explicit opt-in during sign-up.
