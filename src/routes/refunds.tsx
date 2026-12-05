import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";

export const Route = createFileRoute("/refunds")({
  component: RefundsPage,
  head: () => ({
    meta: [
      { title: "Refund, Cancellation & Digital Delivery Policy — Study Buddy" },
      {
        name: "description",
        content:
          "Digital access delivery, auto-renewal disclosures, cancellation steps, and refund eligibility on Study Buddy.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
});

function RefundsPage() {
  return (
    <LegalDocumentLayout
      title="Refund, Cancellation & Delivery Policy"
      subtitle="Clear renewal terms, cancellation steps, and digital software access policy."
    >
      <h2>1. Digital Software Delivery (No Physical Shipping)</h2>
      <p>
        Study Buddy provides cloud-hosted software tools (notes workspace, PDF vault, classrooms,
        courses, and code labs). No physical goods are shipped; eligible plan upgrades activate
        immediately online upon checkout confirmation.
      </p>

      <h2>2. Free Tier &amp; Optional Paid Plans</h2>
      <p>
        Core study features are available on the <strong>$0 Free Tier</strong> with no card
        required. Where optional paid passes (e.g., Study Buddy Pro) are offered via payment
        checkout:
      </p>
      <ul>
        <li>
          <strong>Auto-Renewal Disclosure:</strong> Subscription cadence, price, and renewal terms
          are shown directly adjacent to the checkout/subscribe button before confirmation.
        </li>
        <li>
          <strong>Cancel Anytime:</strong> Cancel anytime before the next billing cycle to stop
          future renewals while retaining access through the end of the current paid period.
        </li>
      </ul>

      <h2>3. Refund Eligibility</h2>
      <ul>
        <li>
          Duplicate charges, accidental renewals within <strong>7 days</strong> of charge without
          substantial quota usage, or verified billing errors are eligible for full refund back to
          the original payment method within 5–7 business days.
        </li>
        <li>
          Submit refund or billing inquiries with your account email via the{" "}
          <Link to="/contact" className="text-[var(--color-primary)] underline">
            Contact &amp; Billing page
          </Link>
          .
        </li>
      </ul>
    </LegalDocumentLayout>
  );
}
