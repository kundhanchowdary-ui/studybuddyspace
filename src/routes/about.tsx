import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About — Study Buddy" },
      {
        name: "description",
        content:
          "About Study Buddy: our privacy-first calm study workspace for school, senior secondary, and college learners.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
});

function AboutPage() {
  return (
    <LegalDocumentLayout
      title="About Study Buddy"
      subtitle="A calm, privacy-respecting study workspace uniting notes, PDFs, calendars, Socratic AI hints, classrooms, and code labs."
    >
      <h2>Our Mission</h2>
      <p>
        Students spend unnecessary hours juggling fragmented PDF viewers, cluttered note folders,
        spoiler-heavy chatbots, and noisy group chats. Study Buddy brings planning, active recall,
        document markup, collaborative study groups, and practical STEM coding into one lightweight
        workspace built cleanly for phones, tablets, and laptops.
      </p>

      <h2>Built Privacy-First</h2>
      <ul>
        <li>
          <strong>Self-hosted typography &amp; local KaTeX:</strong> Zero third-party font CDNs and
          zero session-replay trackers follow you across pages.
        </li>
        <li>
          <strong>Client-side AES-256-GCM local cache encryption:</strong> Offline notes,
          flashcards, and planner schedules saved locally are encrypted in IndexedDB and purged
          automatically on account deletion or sign-out.
        </li>
        <li>
          <strong>Strict multi-tenant access controls:</strong> Row-Level Security across all 30
          database tables and authenticated Storage isolation protect classrooms, groups, and user
          workspaces.
        </li>
      </ul>

      <h2>Operator &amp; Legal Transparency</h2>
      <p>
        <strong>Operator:</strong> [Insert Legal Entity / Proprietor Name] ·{" "}
        <strong>Registered Office:</strong> [Insert Physical Business / Postal Address, City, PIN,
        Country].
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Link to="/contact">
          <Button type="button" variant="outline" className="min-h-[44px]">
            Contact &amp; Grievance Officer
          </Button>
        </Link>
        <Link to="/privacy">
          <Button type="button" variant="outline" className="min-h-[44px]">
            Read Privacy Policy
          </Button>
        </Link>
      </div>
    </LegalDocumentLayout>
  );
}
