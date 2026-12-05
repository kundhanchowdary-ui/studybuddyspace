# Data Retention Schedule & Processing Inventory — Study Buddy

> **Last Updated:** December 5, 2026
> _Informational template only — not legal advice. Obtain qualified legal review before launch._

## Retention Schedule

| Data Category                                                                      | Storage Location                 | Legal Basis / Purpose          | Retention Period               | Purge Mechanism                                       |
| :--------------------------------------------------------------------------------- | :------------------------------- | :----------------------------- | :----------------------------- | :---------------------------------------------------- |
| Auth Identity (`email`, password hash)                                             | Supabase Auth (`auth.users`)     | Contract execution             | Active account lifetime        | Cascading `deleteUser` via `POST /api/account/delete` |
| Profile, Subjects, Struggles, Rooms, Courses, Code Notebooks                       | Supabase PostgreSQL (`public.*`) | Contract execution             | Active account lifetime        | `ON DELETE CASCADE` on user/room/course delete        |
| Avatars & Study Uploads (`avatars`, `study-uploads`)                               | Supabase Object Storage          | Contract execution             | Until user delete / quarantine | Immediate cleanup on quarantine or account deletion   |
| Security Audit Events & Alerts (`security_events`, `security_alerts`)              | Supabase PostgreSQL              | Legitimate interest (security) | **90 days**                    | `public.purge_expired_security_events(90)`            |
| Rate Limit Buckets & Active Session Hashes (`rate_limit_buckets`, `user_sessions`) | Supabase PostgreSQL              | Security / anti-abuse          | 48h (buckets) / active session | Automatic SQL expiry cleanup + global sign-out        |
| Local Encrypted Cache (`studybuddy-offline`)                                       | Browser IndexedDB (AES-256-GCM)  | Offline availability           | Until sign-out or deletion     | `clearOfflineStore()` wipes DB & keystore             |
