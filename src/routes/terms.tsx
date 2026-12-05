import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: "Terms & Conditions — Study Buddy" },
      {
        name: "description",
        content:
          "Terms of Service governing access, acceptable use, intellectual property, and liability on Study Buddy.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
});

function TermsPage() {
  return (
    <LegalDocumentLayout
      title="Terms & Conditions"
      subtitle="The rules, rights, and responsibilities that govern your use of the Study Buddy application."
    >
      <h2>1. Acceptance &amp; Eligibility</h2>
      <p>
        By creating an account or accessing Study Buddy, you agree to these Terms and our{" "}
        <Link to="/privacy" className="text-[var(--color-primary)] underline">
          Privacy Policy
        </Link>
        . Users must meet the minimum digital age eligibility of <strong>13 years</strong> (or
        higher age required under local law unless verifiable parental consent is obtained).
      </p>

      <h2>2. Acceptable Use &amp; User Responsibilities</h2>
      <ul>
        <li>
          Keep login credentials private; enable TOTP Two-Factor Authentication for added safety.
        </li>
        <li>
          Do not upload illegal content, malware, executable payloads, copyrighted exam papers
          without permission, harassment, spam, or prompt-injection attacks.
        </li>
        <li>
          Classrooms and Study Groups administrators are responsible for moderating their
          invite-only rooms and shared external meeting links.
        </li>
      </ul>

      <h2>3. Account Termination &amp; Suspension</h2>
      <p>
        You may delete your account anytime inside Settings. We reserve the right to suspend or
        terminate accounts involved in automated abuse, brute-force attacks, DMCA repeat
        infringement, or minor-safety violations.
      </p>

      <h2>4. Intellectual Property</h2>
      <p>
        You retain ownership of notes, courses, and notebooks you author. By sharing a note publicly
        or posting resources to a Classroom or Study Group, you grant intended recipients permission
        to view and copy that study material within the workspace. All Study Buddy software, UI, and
        branding remain the property of [Insert Legal Entity Name].
      </p>

      <h2>5. Limitation of Liability &amp; Governing Law</h2>
      <p>
        Study Buddy is provided &ldquo;as is&rdquo; for educational assistance. To the maximum
        extent permitted by law, neither Study Buddy nor its operators are liable for indirect or
        consequential damages, exam outcomes, or loss of unexported local browser drafts. These
        Terms are governed by the laws of India, with exclusive jurisdiction in the courts of
        [Insert City, State, India], subject to mandatory consumer protection statutes.
      </p>
    </LegalDocumentLayout>
  );
}
