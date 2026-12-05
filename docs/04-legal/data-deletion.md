# Data Access, Portability & Deletion Procedure — Study Buddy

> **Last Updated:** December 5, 2026
> _Informational template only — not legal advice. Obtain qualified legal review before launch._

## 1. Self-Serve User Rights (`/profile` -> Account)

- **Right to Access & Portability:** Click **Export my data (JSON)** to download all profile metadata, subjects, local notes, flashcards, and planner schedule blocks immediately.
- **Right to Correction:** Edit profile fields, curriculum class/stream/course, subjects, and password anytime inside **Settings**.
- **Right to Erasure / Deletion:**
  1. Navigate to `/profile` -> **Account** -> **Delete account**.
  2. Enter `"DELETE"` to confirm (requires TOTP 2FA `aal2` step-up if enrolled).
  3. Frontend invokes `POST /api/account/delete`, which:
     - Deletes uploaded storage objects under `${userId}/`.
     - Logs a non-PII `account_deleted` security audit record.
     - Executes `admin.auth.admin.deleteUser(userId)` (`ON DELETE CASCADE` erases profile, subjects, struggles, memberships, sessions, courses, notebooks).
     - Emits HTTP `Clear-Site-Data: "cookies", "storage"`.
     - Calls `idbClearAll()` + `signOut()`, wiping local IndexedDB workspaces and AES-GCM encryption keys.

## 2. Under-13 Discovery Rule (COPPA / DPDP Sec. 9)

If any account is reported or discovered to belong to a child under 13 without Verifiable Parental Consent, the operator suspends processing immediately and triggers full erasure via admin deletion.
