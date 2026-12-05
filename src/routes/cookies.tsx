import { createFileRoute } from "@tanstack/react-router";
import { openCookiePreferences } from "@/components/CookieConsentBanner";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/cookies")({
  component: CookiesPage,
  head: () => ({
    meta: [
      { title: "Cookie Policy — Study Buddy" },
      {
        name: "description",
        content:
          "Inventory of essential security cookies, optional workspace preferences, self-hosted fonts, and consent controls on Study Buddy.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
});

function CookiesPage() {
  return (
    <LegalDocumentLayout
      title="Cookie Policy"
      subtitle="Transparent breakdown of every cookie and local browser key Study Buddy uses—with zero third-party ad trackers or session replay."
    >
      <h2>1. Consent Controls</h2>
      <p>
        Optional cookies and aggregate analytics remain <strong>off by default</strong> until you
        explicitly opt in. Update or withdraw your consent at any moment:
      </p>
      <div className="pt-1">
        <Button
          type="button"
          onClick={openCookiePreferences}
          className="tap-spring min-h-[44px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white"
        >
          Manage Cookie Preferences
        </Button>
      </div>

      <h2>2. Cookies &amp; Storage Inventory</h2>
      <ul>
        <li>
          <strong>Strictly Necessary (`__Host-sb_csrf` / `sb_csrf`):</strong> `HttpOnly;
          SameSite=Strict; Secure`. Protects every login, signup, password change, and API mutation
          from CSRF attacks.
        </li>
        <li>
          <strong>Age-Gate Compliance (`__Host-sb_age_lock`):</strong> `HttpOnly; SameSite=Lax;
          Max-Age=86400`. Prevents underage signups from retrying immediately on the same browser.
        </li>
        <li>
          <strong>Auth Session &amp; Encrypted Offline Store:</strong> Supabase JWT session tokens
          plus Web Crypto AES-256-GCM encrypted IndexedDB caches for offline notes, planner, and
          flashcards.
        </li>
        <li>
          <strong>Workspace Preferences (`sidebar_state` &amp; `sb_cookie_consent_v1`):</strong>{" "}
          Stores layout drawer preference and your consent record.
        </li>
      </ul>

      <h2>3. Zero Font Tracking &amp; Zero Session Replay</h2>
      <p>
        Study Buddy self-hosts all fonts (system stack + locally bundled KaTeX math fonts) so your
        IP address is never sent to external font CDNs. Session replay tools (Hotjar, Clarity,
        FullStory) are completely disabled.
      </p>

      <h2>4. How to Disable Cookies in Your Browser</h2>
      <p>
        You can block or delete cookies via browser privacy settings in Chrome, Edge, Safari, or
        Firefox. Disabling strictly necessary cookies will prevent authenticated login and CSRF
        protection from working.
      </p>
    </LegalDocumentLayout>
  );
}
