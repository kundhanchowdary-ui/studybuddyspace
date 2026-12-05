# Mobile & Browser Permissions Disclosure — Study Buddy

> _Informational template only — not legal advice. Obtain qualified legal review before launch._

- **HTTP `Permissions-Policy` Lockdown:** Response headers in `src/start.ts` & `public/_headers` explicitly disable hardware tracking capabilities (`camera=(), microphone=(), geolocation=(), payment=(), usb=()`).
- **File / Photo Picker Only:** Profile avatars and PDF/image doubt uploads use standard OS file picker input triggers (`<input type="file">`) scoped solely to user-selected files; Study Buddy never captures background camera, microphone, contacts, or GPS location.
- **Push Notifications (Optional Opt-In):** `POST /api/mobile/device` stores push device tokens only when explicitly registered by an authenticated user (`user_id` bound via RLS) and deletes them upon account erasure.
