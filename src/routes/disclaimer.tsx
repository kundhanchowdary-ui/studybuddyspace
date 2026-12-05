import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";

export const Route = createFileRoute("/disclaimer")({
  component: DisclaimerPage,
  head: () => ({
    meta: [
      { title: "Disclaimer, IP Notice & DMCA Policy — Study Buddy" },
      {
        name: "description",
        content:
          "Educational & AI accuracy disclaimer, copyright ownership, and DMCA takedown/counter-notice procedures.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
});

function DisclaimerPage() {
  return (
    <LegalDocumentLayout
      title="Disclaimer, IP & DMCA Policy"
      subtitle="Important boundaries regarding AI tutoring accuracy, intellectual property ownership, and copyright takedown requests."
    >
      <h2>1. Educational &amp; AI Output Disclaimer</h2>
      <p>
        Study Buddy provides learning assistance, spaced-repetition tools, practice code execution,
        and Socratic AI tutoring (powered by Puter.js). AI-generated hints, summaries, flashcards,
        and peer replies may contain errors and do not replace certified teachers, official exam
        syllabi, medical training, or professional legal/engineering advice.
      </p>

      <h2>2. Intellectual Property &amp; Open-Source Credits</h2>
      <p>
        Study Buddy trademarks, logos, source code, and curated design assets are protected under
        applicable copyright and trademark law. Open-source dependencies (React, TanStack, KaTeX,
        Lucide, Tailwind CSS, Pyodide) remain licensed under their respective MIT/Apache/MPL terms.
      </p>

      <h2>3. DMCA Copyright Agent &amp; Takedown Procedure</h2>
      <p>
        We respect third-party copyrights and respond promptly to valid takedown notices under the
        Digital Millennium Copyright Act (DMCA) and the Indian Copyright Act, 1957:
      </p>
      <ul>
        <li>
          <strong>Designated Agent:</strong> [Insert DMCA Agent Name], [Insert Postal Address] ·{" "}
          <code>dmca@[yourdomain.example]</code> (register via U.S. Copyright Office DMCA Directory
          prior to US commercial launch).
        </li>
        <li>
          <strong>Takedown Notice Requirements:</strong> Identify the copyrighted work, the specific
          infringing URL/room/note slug, your contact details, a good-faith belief statement, and a
          signature under penalty of perjury.
        </li>
        <li>
          <strong>Counter-Notice &amp; Repeat Infringer Policy:</strong> Users whose content is
          removed may submit a signed counter-notice. Accounts with repeated verified copyright
          violations are permanently terminated. Submit notices through{" "}
          <Link to="/contact" className="text-[var(--color-primary)] underline">
            Contact &amp; DMCA Form
          </Link>
          .
        </li>
      </ul>
    </LegalDocumentLayout>
  );
}
