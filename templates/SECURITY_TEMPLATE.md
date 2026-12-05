# Authentication, Session & Security Architecture — Study Buddy (`studybuddyspace`)

> **Document Status:** Phase 7 — Auth, Identity, Privacy & Secrets Specification (Pre-Implementation Gate)  
> **Date:** December 4, 2026  
> **Synthesized Using:** `agency-data-privacy-officer`, `agency-privacy-engineer`, `agency-backend-architect`, `agency-sre-site-reliability-engineer`  
> **Approved Inputs:** [PRD.md](../docs/01-project/PRD.md), [ARCHITECTURE.md](../docs/02-architecture/ARCHITECTURE.md), [DATABASE_TEMPLATE.md](./DATABASE_TEMPLATE.md), [API_TEMPLATE.md](./API_TEMPLATE.md)  
> **Scope Rule:** Design and security specification only. No application code modified in this phase.

---

## Section 1 — Authentication Method

- **Selected Pattern:** **Hybrid Authentication (JWT Access + Rotating Refresh Tokens via Supabase Auth + HttpOnly SSR/CSRF Cookies + Google OAuth 2.0 PKCE)**
- **Options Evaluated & Justification:**
  - _Pure Server-Side Session Cookie:_ Great for monolithic SSR, but Study Buddy uses Supabase PostgREST + Realtime WebSockets directly from the browser (`auth.uid()` RLS), which require a short-lived signed JWT.
  - _Pure Magic Link / Passkey-Only:_ Too much friction for Class 9–12 students who frequently switch between school, home, and shared devices without reliable email/passkey sync.
  - _Why Hybrid Wins:_ Combines **1-click Google OAuth (PKCE)** and **Email + Password** with short-lived JWTs (`15–30 min`), **rotating server-tracked refresh tokens** (`auth.sessions` / `auth.refresh_tokens`), and `HttpOnly; Secure; SameSite=Lax` cookies for SSR/anti-circumvention state.

---

## Section 2 — User Registration / Signup

### Fields Collected

- **Required:** `email` (RFC-validated, lowercased), `password` (`8–72` chars), `birth_month` + `birth_year` (COPPA age gate), `terms_accepted` (`true`).
- **Optional:** `display_name` (defaults to `"Student"` until `/onboarding`), `marketing_opt_in` (`false` default).

### Password Requirements & Breach Checking

- Minimum **8 characters** (recommended `12+`), maximum `72` bytes (bcrypt safety).
- Reject common/weak passwords (dictionary check) and check against **HaveIBeenPwned (HIBP) Pwned Passwords API** using **k-anonymity** (send only the first 5 characters of the uppercase SHA-1 hash; never transmit the plaintext password or full hash).

### Email Verification

- **Required before full workspace access:** New email/password signups receive a 24-hour signed verification link; unverified accounts cannot post to `/buddies`, share public notes, or upload PDFs. (Google OAuth accounts with `email_verified: true` are auto-verified.)

### Age Gate at Signup (COPPA & Minor Safety Compliance)

- **UI Rule:** Display neutral **`Birth Month`** and **`Birth Year`** dropdowns with **no pre-selected adult year** (default placeholder: `"Select month / year"`).
- **Zero-Hint Rule:** Do **NOT** display _"You must be 13+ to join"_ or _"Under 13s cannot register"_ on the age-gate screen.
- **Anti-Retry Cookie Lock:** If submitted birth month/year calculates age **`< 13`**, set a signed `HttpOnly; Secure; SameSite=Lax` cookie (`sb_age_lock=1; Max-Age=86400`) and show a neutral message (_"We're sorry, you are not eligible to create an independent account right now."_), blocking immediate Back-button retries with a fake adult birth year.
- **Under-13 Discovery & Parental Consent / Erasure Rule (`agency-data-privacy-officer`):** If an account is ever discovered to belong to a child under 13, immediately **suspend processing and hard-delete all personal data** (`auth.admin.deleteUser` → `CASCADE`) unless **Verifiable Parental Consent (VPC)** is obtained and recorded before any data collection.

### Consent Checkboxes (GDPR Art. 6(1)(a) / DPDP)

- **Terms of Service & Privacy Policy:** Explicit, **unchecked** checkbox (`required`).
- **Marketing / Product Updates:** **Separate, unchecked** checkbox (`optional`)—never bundled with Terms of Service.

---

## Section 3 — Login

- **Identifier:** `email` (normalized lowercase, trimmed).
- **Password Verification:** Constant-time verification (`argon2id` / `bcrypt` inside Supabase GoTrue) to eliminate timing side-channel attacks.
- **Failed Attempt Rate Limiting:**
  - `10` failed attempts per `15 minutes` per IP + progressive exponential backoff (`2s`, `4s`, `8s`) after `5` consecutive failures on an account.
- **Consistent Anti-User-Enumeration Errors:** Always return HTTP `401` with **`"Invalid email or password."`**—never reveal whether an email exists, is unverified, or used Google OAuth.
- **"Remember Me":** Standard session uses a `7-day` rotating refresh token; checking `"Remember me"` extends the refresh window to `30 days` (idle timeout `14 days`).
- **Device & Session Tracking:** `/profile` → **Active Sessions** lists device/browser metadata, approximate region, last active timestamp, and a **`Revoke`** / **`Sign out all other devices`** button.

---

## Section 4 — Session Management

| Parameter                    | Configuration                                                        | Security Rationale                                                                      |
| :--------------------------- | :------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| **Session Storage**          | Server-side `auth.sessions` + `auth.refresh_tokens` (Postgres)       | Enables instant remote revocation, concurrent session caps, and reuse detection.        |
| **Access Token TTL**         | **15 – 30 minutes** (`900s – 1800s`)                                 | Limits blast radius if a short-lived JWT is intercepted.                                |
| **Refresh Token TTL**        | **7 days** (default) / **30 days** (`Remember me`)                   | Balances student convenience with periodic re-authentication.                           |
| **Token Rotation**           | Rotate refresh token on **every** refresh, login, & privilege change | Reusing an already-rotated refresh token revokes the entire session family.             |
| **Password Change / Reset**  | **Invalidate 100% of active sessions & refresh tokens**              | Immediately locks out any attacker holding a stolen session.                            |
| **Concurrent Session Limit** | Max **5 active sessions** per user (oldest evicted FIFO)             | Prevents credential sharing across large groups while allowing phone + laptop + tablet. |
| **Cookie Flags**             | `Secure; HttpOnly; SameSite=Lax; Path=/`                             | Blocks JS access (`XSS`), plain-HTTP transmission, and cross-site POST CSRF.            |

```http
Set-Cookie: sb_csrf=7f9c...; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600
Set-Cookie: sb_age_lock=1; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400
```

---

## Section 5 — Multi-Factor Authentication (MFA)

| Method                                                     | Status              | Use Case                                                        |
| :--------------------------------------------------------- | :------------------ | :-------------------------------------------------------------- |
| **TOTP Authenticator App** (Google Auth, Authy, 1Password) | **Primary (v1)**    | Standard 6-digit RFC 6238 code for students & staff             |
| **WebAuthn / Passkeys** (Touch ID, Face ID, Windows Hello) | **Optional (v1.5)** | Phishing-resistant hardware/biometric 2FA                       |
| **SMS / Email OTP**                                        | **Not Primary**     | Avoided as primary MFA due to SIM-swap & inbox-compromise risks |

- **When MFA Is Required:**
  - **Mandatory:** All `admin` and `moderator` accounts.
  - **Step-Up Challenge (when enrolled):** Changing email/password, disabling MFA, exporting full workspace, or deleting account.
- **Backup Codes:** Generate **10 single-use 10-character codes** at enrollment; display **once** for download/print; store **only Argon2/SHA-256 hashes** in DB (`used_at` marked on redemption).

### MFA Enrollment & Verification Flows

```text
[MFA ENROLLMENT]
Profile Security -> "Enable 2FA" -> Server generates TOTP secret + otpauth:// QR
  -> User scans in Authenticator App -> Enters 6-digit TOTP code
  -> Server verifies code -> Stores encrypted secret + generates 10 hashed backup codes
  -> User downloads backup codes -> MFA active (AAL2)

[MFA VERIFICATION]
User submits Email + Password (AAL1) -> Server checks mfa_factors
  -> If enrolled: Return challenge_id (do NOT issue full AAL2 session yet)
  -> User enters 6-digit TOTP (or Backup Code) -> Rate limit: 5 tries / 15m
  -> Valid -> Issue AAL2 JWT + rotate session
```

---

## Section 6 — Password Reset

1. **Request (`POST /api/v1/auth/password-reset/request`):**
   - Rate-limited: **3 requests / 15 min per IP** AND **3 requests / hour per email**.
   - **Anti-Enumeration:** Always returns `202 Accepted` with `"If an account with that email exists, we sent a password reset link."`
2. **Reset Token:** Cryptographically random **256-bit** token (`crypto.getRandomValues`), stored **only as SHA-256 hash**, **`30-minute` TTL**, **single-use** (`used_at` timestamp).
3. **Reset Form & Post-Reset Hardening:**
   - Enforces full password policy + HIBP breach check.
   - Atomically marks token `used_at = now()`, updates password hash, **invalidates all active sessions**, and sends a **"Your password was changed"** security alert email.

```ts
// Conceptual server-side password reset confirmation flow
async function confirmPasswordReset(rawToken: string, newPassword: string) {
  const tokenHash = await sha256Hex(rawToken);
  const record = await db.findValidResetToken(tokenHash); // expires_at > now() AND used_at IS NULL
  if (!record) throw new UnauthorizedError("Reset link is invalid or expired.");

  await assertPasswordNotBreached(newPassword); // HIBP k-anonymity check
  await db.transaction(async (tx) => {
    await tx.markResetTokenUsed(record.id);
    await tx.updateUserPasswordHash(record.userId, await hashPassword(newPassword));
    await tx.revokeAllUserSessions(record.userId); // Force re-login everywhere
  });
  await mailer.sendPasswordChangedNotice(record.userId);
}
```

---

## Section 7 — Account Management

- **Update Profile (`PATCH /api/v1/users/me`):** Changing `email` requires current password / MFA step-up AND sends a verification link to the **new** email before switching.
- **Change Password:** Requires `currentPassword` verification (plus MFA if enrolled) and immediately revokes all other sessions.
- **Download My Data (`POST /api/v1/users/me/export` — GDPR Art. 20 Portability):** Generates a 5-minute signed `.zip` containing profile JSON, Markdown notes, flashcards, planner blocks, and PDFs.
- **Deactivate vs. Delete (`DELETE /api/v1/users/me` — GDPR Art. 17 / DPDP Right to Erasure):**
  - _Deactivate (Optional Soft-Pause):_ Sets `show_in_buddy_feed = false` and disables login until reactivated.
  - _Delete Account (Hard Erasure):_ Requires typed `"DELETE"` confirmation (+ MFA if enabled). Runs `account-delete` Edge Function to delete all private Storage objects (`/pdfs`, `/note-assets`, `/doubt-snips`), calls `auth.admin.deleteUser(uid)` (`ON DELETE CASCADE` across all user tables), anonymizes `audit_logs.actor_user_id = NULL`, and logs a non-PII erasure completion record (`agency-privacy-engineer` rule).

---

## Section 8 — Secrets Management (Critical)

- **Never commit `.env` or real secrets to Git:** `.env` and `.dev.vars` must remain in `.gitignore`; only `.env.example` with empty placeholder keys is committed.
- **Zero Secrets & Zero AI API Keys in Frontend:**
  - `VITE_*` variables may hold **only** public client config (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).
  - **No AI API keys exist anywhere** (client or server) because AI doubt solving runs client-side via **Puter.js (`puter.ai.chat`)**.
- **Runtime Injection & Production Secrets Manager:**
  - Server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`, SMTP API key, Sentry auth token, Wrangler deploy token) are stored in **Supabase Edge Secrets**, **Cloudflare Worker Secrets**, and **GitHub Actions Encrypted Secrets**—loaded strictly from environment variables at runtime.

---

## Section 9 — Security Headers & Cookies (Auth-Specific)

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Access-Control-Allow-Origin: https://studybuddyspace.com
Access-Control-Allow-Credentials: true
Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
Access-Control-Allow-Headers: Authorization, Content-Type, X-Request-Id, X-CSRF-Token
```

- **CSRF Protection:** State-changing API calls require `Authorization: Bearer <jwt>` (non-ambient header) plus a double-submit `X-CSRF-Token` matching an `HttpOnly` cookie on any cookie-authenticated SSR form handlers (login, logout, password change).
- **CORS:** Strictly locked to `https://studybuddyspace.com` and `https://www.studybuddyspace.com` (`http://localhost:5173` in dev only). Never `*` with credentials.

---

## Section 10 — Logging & Monitoring (Auth)

- **Events Logged (with `requestId`, `ipHash`, `userAgent`, `timestamp`):**
  - `auth.signup.success` / `auth.signup.age_blocked`
  - `auth.login.success` / `auth.login.failed`
  - `auth.password_reset.requested` / `auth.password_reset.completed`
  - `auth.mfa.enrolled` / `auth.mfa.verified` / `auth.mfa.failed`
  - `auth.session.created` / `auth.session.revoked` / `auth.session.reuse_detected`
- **Zero Sensitive Data in Logs:** **Never** log plaintext passwords, reset tokens, JWTs, backup codes, or raw emails in application error logs.
- **Alerting Rules:**
  - `>= 20` failed logins from a single IP in 5 min (credential stuffing).
  - `>= 10` password reset requests across distinct accounts from one IP in 10 min.
  - Refresh-token reuse detection (`auth.session.reuse_detected`).
- **Retention:** Auth security logs retained **90 days** hot, **1 year** archived in immutable audit storage.

---

## Section 11 — Mobile-Specific (PWA & Future Native)

- **Secure Local Storage:**
  - _v1 Web PWA:_ Never store secrets or raw tokens in plain `localStorage` where avoidable; **`signOut()` explicitly purges all user-scoped IndexedDB (`idb`) stores and Workbox caches** so shared/family devices cannot leak notes or sessions.
  - _Post-v1 Native App:_ Store refresh tokens strictly in **iOS Keychain** (`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`) and **Android Keystore / EncryptedSharedPreferences**—never `SharedPreferences` or `UserDefaults`.
- **Biometric Authentication (Post-v1 Native):** Support **Face ID / Touch ID** and **Android BiometricPrompt** as an app-unlock gate before releasing Keychain/Keystore session tokens.
- **App-Level Session Timeout:** Require re-authentication (or biometric/MFA prompt) after **15 minutes** of inactivity before sensitive actions (delete account, export data, change email/password).
- **Push Notification Token Registration:** Device push tokens (`VAPID` subscription / `FCM` / `APNs`) are registered **only** over an authenticated `POST /api/v1/notifications/devices` call bound to `auth.uid()`, and deleted immediately on `logout` or account deletion.

---

## Security & Identity Gate Checklist

- [x] Hybrid JWT + rotating refresh token + OAuth PKCE architecture defined
- [x] COPPA age gate (`birth_month` + `birth_year`, no pre-fill, no `<13` hint, lock cookie, `<13` delete/VPC rule) specified
- [x] Constant-time password check, HIBP k-anonymity breach check, and anti-enumeration errors enforced
- [x] Session rotation, password-change full session invalidation, and `HttpOnly; Secure; SameSite=Lax` cookies defined
- [x] TOTP MFA + hashed single-use backup codes specified for admins & sensitive actions
- [x] Zero secrets in Git/frontend and zero server AI API keys (Puter.js client-side AI) verified
- [x] Auth logging (`requestId`, zero secrets/passwords) and brute-force alerting configured
