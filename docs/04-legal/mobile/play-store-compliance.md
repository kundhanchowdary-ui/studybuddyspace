# Google Play Developer Compliance — Study Buddy (PWA / TWA / Mobile)

> _Informational template only — not legal advice. Applicable if packaging as Trusted Web Activity / Android app._

- **Google Play Developer Program Policy & Families Policy:** Maintain server-enforced 13+ age gate (`/api/auth/signup`), publish accessible Privacy Policy (`/privacy`) in Store Listing + in-app footer, disclose all Data Safety categories (email, user ID, optional photos/PDFs, security logs).
- **In-App Account Deletion Requirement (Play Policy):** Satisfied via `/profile` -> _Account_ -> _Delete account_ (`POST /api/account/delete`) plus documented deletion steps in [../data-deletion.md](../data-deletion.md).
- **Play Billing & Subscriptions:** If monetizing inside an Android Play binary, digital subscriptions must use Google Play Billing Library (or eligible Alternative Billing where permitted) with transparent renewal/cancel terms ([../refunds.md](../refunds.md)).
- **App Signing Keys:** Never store Android upload keystores or `.jks` passwords in Git; use Play App Signing + CI/CD encrypted secrets.
- **Third-Party SDK Register:** Supabase JS (`@supabase/supabase-js`), TanStack Router/Start, Radix Primitives, KaTeX, Puter.js (`js.puter.com` AI SDK) — zero ad networks (`AdMob`/`Meta SDK`) or device-fingerprinting SDKs bundled.
