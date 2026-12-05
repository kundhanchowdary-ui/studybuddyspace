import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Privacy Policy — Study Buddy" },
      {
        name: "description",
        content:
          "How Study Buddy collects, stores, encrypts, retains, and deletes personal data under GDPR, DPDP Act, and COPPA.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
});

function PrivacyPage() {
  return (
    <LegalDocumentLayout
      title="Privacy Policy"
      subtitle="Clear details on what information Study Buddy collects, why we need it, where it is stored, and how you control or delete it."
    >
      <h2>1. Information We Collect</h2>
      <ul>
        <li>
          <strong>Account &amp; Authentication Data:</strong> Email address, display name, salted
          password hash or Google OAuth identity managed by Supabase Auth, plus server-verified age
          eligibility attestation (13+). Passwords are never logged or stored in plaintext.
        </li>
        <li>
          <strong>Academic Profile &amp; Workspace Data:</strong> Selected class/year,
          board/stream/course, subjects, current chapters, bio, focus session minutes, XP/badges,
          classrooms, study group messages/polls, courses, and code notebooks.
        </li>
        <li>
          <strong>Uploaded Study Media:</strong> Profile avatars (up to 6 MB) and PDF/image files
          (up to 25 MB) scanned for valid file signatures and disallowed active script payloads.
        </li>
        <li>
          <strong>Security &amp; Session Metadata:</strong> Hashed IP addresses (`ip_hash`), request
          IDs, user-agent strings, and audit timestamps stored for rate-limiting, fraud defense, and
          incident detection.
        </li>
      </ul>

      <h2>2. Why &amp; How We Use It</h2>
      <p>
        Data is processed strictly to deliver your study workspace, authenticate sessions, match
        curriculum subjects, sync classrooms and chapter buddies in realtime, run server security
        quotas/moderation, and comply with statutory legal obligations.
      </p>

      <h2>3. Storage, Encryption &amp; Third-Party Processors</h2>
      <ul>
        <li>
          <strong>Supabase Cloud (PostgreSQL &amp; Storage):</strong> Stores accounts, Postgres data
          (AES-256 encrypted at rest, gated by Row-Level Security on all 30 tables), and media
          objects.
        </li>
        <li>
          <strong>Cloudflare Edge Runtime:</strong> Serves TLS-encrypted SSR pages and security
          middleware.
        </li>
        <li>
          <strong>Puter.js Client AI (`js.puter.com`):</strong> Executed only when you invoke AI
          hints/summaries; sends only academic subject and sanitized study prompt text (never your
          email or account secrets).
        </li>
        <li>
          <strong>Local Browser Cache:</strong> Offline notes, flashcards, and planner blocks are
          encrypted locally using Web Crypto AES-256-GCM before storage in browser IndexedDB.
        </li>
      </ul>

      <h2>4. Retention Schedule</h2>
      <ul>
        <li>
          Active account, notes, rooms, and courses remain until you delete them or delete your
          account.
        </li>
        <li>
          Security audit events and rate-limit buckets are purged on a 90-day retention cycle
          (`purge_expired_security_events`).
        </li>
        <li>Session timeout auto-locks inactive sessions after 30 minutes of inactivity.</li>
      </ul>

      <h2>5. Your Data Rights (GDPR, India DPDP Act &amp; CCPA)</h2>
      <ul>
        <li>
          <strong>Access &amp; Portability:</strong> Download a complete JSON copy of your profile,
          subjects, notes, flashcards, and schedule anytime in{" "}
          <Link to="/profile" className="text-[var(--color-primary)] underline">
            Settings &rarr; Account &rarr; Export my data
          </Link>
          .
        </li>
        <li>
          <strong>Correction:</strong> Update academic details, display name, or avatar in Settings.
        </li>
        <li>
          <strong>Deletion (Erasure):</strong> Permanently erase your account (`POST
          /api/account/delete`), cascading database records, avatar storage objects, and local
          IndexedDB encryption keys.
        </li>
        <li>
          <strong>Opt-out / Objection:</strong> Uncheck optional analytics or marketing preferences
          anytime, or contact our Data Protection / Grievance Officer via the{" "}
          <Link to="/contact" className="text-[var(--color-primary)] underline">
            Contact page
          </Link>
          .
        </li>
      </ul>
    </LegalDocumentLayout>
  );
}
