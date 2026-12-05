# Apple App Store Compliance — Study Buddy (PWA / Future iOS)

> _Informational template only — not legal advice. Applicable if shipping to Apple App Store._

- **Apple Developer Program License Agreement:** Publish Privacy Policy (`/privacy`), Terms of Service (`/terms`), and clear Support URL (`/contact`) inside App Store Connect.
- **Guideline 5.1.1(v) Account Deletion:** Full in-app self-serve deletion implemented in `/profile` -> _Delete account_ (`POST /api/account/delete` erasing auth identity, Postgres rows, Storage objects, and local cache).
- **Guideline 4.8 Sign in with Apple:** Required alongside Google OAuth if distributed as a native iOS App Store binary offering third-party social login.
- **Guideline 3.1.1 In-App Purchase:** Any digital subscription unlocked inside a native iOS app must support StoreKit / IAP with clear auto-renewal price, duration, cancellation instructions, and Privacy/Terms links adjacent to purchase CTAs.
- **Signing & Provisioning:** Keep Apple Distribution Certificates & `.p8` App Store Connect API keys strictly in CI/CD Secrets Manager.
