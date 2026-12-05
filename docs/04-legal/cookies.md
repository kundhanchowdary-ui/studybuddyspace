# Cookie Policy — Study Buddy (`studybuddyspace`)

> **Effective Date:** December 5, 2026 · **Version:** `v1.3`
> _Informational template only — not legal advice. Obtain qualified legal review before launch._

## Cookie & Storage Inventory

| Key / Cookie                 | Category               | Flags                                           | Purpose                           |
| :--------------------------- | :--------------------- | :---------------------------------------------- | :-------------------------------- |
| `__Host-sb_csrf` (`sb_csrf`) | Strictly Necessary     | `HttpOnly; Secure; SameSite=Strict; Path=/`     | Double-submit CSRF protection     |
| `__Host-sb_age_lock`         | Strictly Necessary     | `HttpOnly; Secure; SameSite=Lax; Max-Age=86400` | COPPA `< 13` retry block          |
| `sidebar_state`              | Optional Preferences   | `SameSite=Lax; Secure`                          | Sidebar open/collapsed state      |
| `sb_cookie_consent_v1`       | Strictly Necessary     | `localStorage`                                  | Stores user consent selections    |
| `studybuddy-offline`         | Functional / Encrypted | IndexedDB (`AES-256-GCM`)                       | Offline encrypted workspace cache |

## Privacy Guarantees

- **Optional Preferences & Analytics:** Off by default (`false`); never pre-checked. Controlled via Cookie Consent Banner, Footer ("Manage Cookies"), or `/cookies`.
- **Session Replay:** Permanently OFF.
- **Self-Hosted Fonts:** System sans/mono + bundled KaTeX `.woff2` files; zero external Google Fonts / Typekit CDNs.
- **Browser Controls:** Users may clear or block cookies in browser privacy settings (note disabling `__Host-sb_csrf` blocks authenticated writes).
