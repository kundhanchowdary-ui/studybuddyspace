# Legal Compliance Master Template & Implementation Map — Study Buddy (`studybuddyspace`)

> **Effective Date:** December 5, 2026 · **Version:** `v1.3`  
> **Disclaimer:** I am not a lawyer. These drafts and controls are informational compliance templates, not formal legal advice. Obtain qualified legal review before commercial launch.

---

## Live Application Routes & UI Placement Map

| Legal Requirement                        | Live Route / Control                                                                                                | Documentation File                                                                  | Status      |
| :--------------------------------------- | :------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------- | :---------- |
| **About & Operator Info**                | [`/about`](../src/routes/about.tsx) (linked in header & `<SiteFooter />`)                                           | `docs/04-legal/contact.md`                                                          | Implemented |
| **Contact & India Grievance Officer**    | [`/contact`](../src/routes/contact.tsx) -> `POST /api/contact` (`contact_inquiries` table)                          | `docs/04-legal/contact.md`, `grievance.md`                                          | Implemented |
| **Privacy Policy**                       | [`/privacy`](../src/routes/privacy.tsx) (linked in `<SiteFooter />` & signup)                                       | `docs/04-legal/privacy.md`                                                          | Implemented |
| **Terms & Conditions**                   | [`/terms`](../src/routes/terms.tsx) (linked in `<SiteFooter />` & signup)                                           | `docs/04-legal/terms.md`                                                            | Implemented |
| **Cookie Policy & Consent Banner**       | [`/cookies`](../src/routes/cookies.tsx) + global [`CookieConsentBanner`](../src/components/CookieConsentBanner.tsx) | `docs/04-legal/cookies.md`                                                          | Implemented |
| **Refund, Cancellation & Renewal Terms** | [`/refunds`](../src/routes/refunds.tsx) + renewal terms next to `/` upgrade CTA                                     | `docs/04-legal/refunds.md`                                                          | Implemented |
| **Disclaimer, IP Notice & DMCA**         | [`/disclaimer`](../src/routes/disclaimer.tsx) (linked in `<SiteFooter />` & `/auth`)                                | `docs/04-legal/disclaimer.md`, `dmca-agent.md`, `dmca-procedure.md`, `ip-notice.md` | Implemented |
| **COPPA 13+ Server Age Gate**            | `/auth` neutral Month/Year selector + server `POST /api/auth/signup` + `HttpOnly` `__Host-sb_age_lock`              | `docs/04-legal/data-deletion.md`                                                    | Implemented |
| **Self-Serve Data Export & Deletion**    | `/profile` -> _Account_ -> JSON Export & Delete (`POST /api/account/delete` + `Clear-Site-Data`)                    | `docs/04-legal/data-retention.md`, `data-deletion.md`                               | Implemented |
| **India Business, DPDP & CERT-In Guide** | Corporate/pre-launch checklist                                                                                      | `docs/04-legal/business-compliance.md`                                              | Documented  |
| **Mobile Store Compliance**              | Play / App Store / Permissions specs                                                                                | `docs/04-legal/mobile/*.md`                                                         | Documented  |

---

## Section 1 — Essential Legal Pages Summary

1. **Privacy Policy (`/privacy` & [privacy.md](../docs/04-legal/privacy.md)):** Enumerates account auth, academic workspace data, file uploads, hashed security logs, Supabase/Cloudflare/Puter.js processors, local Web Crypto AES-256-GCM encryption, 90-day security retention, and user GDPR/DPDP/CCPA rights (`v1.3`).
2. **Terms & Conditions (`/terms` & [terms.md](../docs/04-legal/terms.md)):** Establishes 13+ eligibility, acceptable use/academic integrity, room moderation duties, termination rights, user content IP vs platform IP ownership, liability cap, and Indian governing law.
3. **Cookie Policy (`/cookies` & [cookies.md](../docs/04-legal/cookies.md)):** Documents strictly necessary cookies (`__Host-sb_csrf`, `__Host-sb_age_lock`) and optional workspace preferences (`sidebar_state`, optional analytics default OFF), self-hosted fonts, disabled session replay, and interactive Manage Preferences controls.
4. **Additional Pages (`/refunds`, `/disclaimer`, `/about`, `/contact`):** Cover digital software delivery (no shipping), Pro renewal/7-day refund eligibility, AI tutoring accuracy disclaimer, DMCA copyright agent & takedown/counter-notice procedure, and India Grievance Officer (`24h` ack / `15d` resolution).

---

## Section 2 — Consent & Notice Controls

- **Cookie Consent Banner (`src/components/CookieConsentBanner.tsx`):** Non-blocking banner with `Accept all`, `Reject optional`, and native `<dialog>` `Manage Preferences`. Functional preferences and optional analytics default to `false` (never pre-checked).
- **Terms & Privacy Checkbox (`/auth`):** Separate unchecked checkbox linking directly to `/terms` and `/privacy`.
- **Marketing Opt-In Checkbox (`/auth`):** Separate unchecked optional checkbox disclosing 1-click unsubscribe and postal address in every email.
- **COPPA Age Gate (`/auth` & `api.auth.signup.ts`):** Birth Month & Year selectors with no pre-selected adult year and zero `"under 13s can't join"` hint; underage submissions lock retries via `HttpOnly` `__Host-sb_age_lock` cookie (`Max-Age=86400`).
- **Session Replay & Self-Hosted Fonts:** Zero session replay SDKs anywhere in code or bundles; zero third-party font CDNs (`fonts.googleapis.com` / `fonts.gstatic.com` absent; KaTeX `.woff2` fonts bundled locally).

---

## Section 3 — Marketing Email Requirements

Every promotional or product-update email sent to opted-in users must contain:

1. Working **1-click Unsubscribe** link.
2. Valid **Physical Postal Mailing Address**: `[Insert Street Address, City, State, PIN Code, India]`.
3. Where paid plans are promoted or checkout appears, **clear auto-renewal price & cancellation instructions** directly adjacent to the CTA (`src/routes/index.tsx`, `/refunds`).
4. Proven record of explicit opt-in consent (`marketing_opt_in = true` stored in `auth.users` metadata).

---

## Section 4 & Section 5 — DMCA, Data Rights & Retention

- **DMCA:** Designated agent record ([dmca-agent.md](../docs/04-legal/dmca-agent.md)), notice & counter-notice rules, and 3-strike Repeat Infringer termination policy ([dmca-procedure.md](../docs/04-legal/dmca-procedure.md)).
- **Data Rights:** Access/portability via JSON export (`/profile`), correction in Settings, hard deletion via `POST /api/account/delete` (`Clear-Site-Data` + storage purge + `auth.users` cascade + IndexedDB keystore wipe), and 90-day SQL audit log cleanup (`purge_expired_security_events`).

---

## Section 6 & Section 7 — India Business & Mobile Compliance

- **India Assessment ([business-compliance.md](../docs/04-legal/business-compliance.md)):** Entity registration, PAN/TAN/GST, founder/contractor IP assignment, DPDP Act notice & Sec. 9 under-18 child consent review for India commercial launch, CERT-In 6-hour incident/180-day archival log evaluation, Consumer Protection (E-Commerce) Rules pricing disclosures, and OSS register.
- **Mobile Store Guides ([docs/04-legal/mobile/](../docs/04-legal/mobile/play-store-compliance.md)):** Google Play Data Safety & deletion compliance, Apple Guideline 5.1.1(v) / 4.8 Sign-in with Apple / IAP rules, and strict hardware `Permissions-Policy`.

---

## Section 9 — Launch Legal Checklist

- [x] Privacy Policy published and linked in footer (`/privacy` + `docs/04-legal/privacy.md`)
- [x] Terms of Service published and linked (`/terms` + `docs/04-legal/terms.md`)
- [x] Cookie Policy published with consent banner (`/cookies` + `<CookieConsentBanner />`)
- [x] Cookie consent banner implemented (not pre-checked)
- [x] Age gate at signup implemented (COPPA Month/Year, zero hint, server `HttpOnly` cookie lock)
- [x] Terms acceptance & Marketing opt-in separated & unchecked, with 1-click unsubscribe + postal address disclosures
- [x] Renewal terms & Refund link next to upgrade/subscribe disclosure ([index.tsx](../src/routes/index.tsx) & `/refunds`)
- [ ] **Pre-Launch Operator Action:** Replace `[Insert ...]` entity/agent placeholders and register DMCA agent with U.S. Copyright Office ($6 fee) if targeting US users ([dmca-agent.md](../docs/04-legal/dmca-agent.md))
- [x] Session replay turned OFF (zero session-recording scripts)
- [x] Fonts self-hosted (system font stack + locally bundled KaTeX fonts; zero external font CDNs)
- [x] Data export & account deletion process implemented and documented (`/profile`, `POST /api/account/delete`, `data-deletion.md`)
- [x] Grievance / contact page & form published (`/contact` + `grievance.md` + `contact_inquiries`)
- [ ] **Pre-Launch Mandatory Action:** Obtain qualified legal review from licensed counsel (and verify India DPDP 13–17 parental consent requirements & CERT-In 180-day log archival) prior to public commercial launch

---

> **Disclaimer:** _I am not a lawyer. These are informational compliance templates and technical controls, not legal advice. Obtain qualified legal review before launching publicly or accepting payments._
