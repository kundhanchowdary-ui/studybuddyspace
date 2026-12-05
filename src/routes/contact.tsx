import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { secureApiFetch } from "@/lib/csrf";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    meta: [
      { title: "Contact, Support & Grievance Officer — Study Buddy" },
      {
        name: "description",
        content:
          "Reach Study Buddy support, privacy requests, DMCA copyright notices, or our appointed Grievance Officer.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
});

function ContactPage() {
  const [category, setCategory] = useState<
    "support" | "privacy" | "grievance" | "dmca" | "billing"
  >("support");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [refId, setRefId] = useState<string | null>(null);

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !email.includes("@") || message.trim().length < 10) {
      toast.error("Complete your name, valid email, subject, and message (min 10 chars).");
      return;
    }
    setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const res = await secureApiFetch("/api/contact", {
        method: "POST",
        accessToken: sessionData.session?.access_token,
        body: JSON.stringify({ category, name, email, subject, message }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        referenceId?: string;
        error?: { message?: string };
      };
      if (!res.ok) throw new Error(json.error?.message || "Submission failed.");
      setRefId(json.referenceId || "submitted");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      toast.success("Inquiry logged cleanly! Keep your reference ID for tracking.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send message.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <LegalDocumentLayout
      title="Contact, Legal Notice & Grievance Officer"
      subtitle="Reach support, privacy & data rights teams, DMCA agent notices, or the appointed Grievance Officer."
    >
      <h2>Direct Contacts &amp; Statutory Details</h2>
      <ul>
        <li>
          <strong>General Support &amp; Billing:</strong> <code>support@[yourdomain.example]</code>
        </li>
        <li>
          <strong>Privacy / Data Protection Officer (GDPR / DPDP):</strong>{" "}
          <code>privacy@[yourdomain.example]</code>
        </li>
        <li>
          <strong>DMCA Copyright Agent:</strong> <code>dmca@[yourdomain.example]</code>
        </li>
        <li>
          <strong>Appointed Grievance Officer (India IT Rules / DPDP Act):</strong> [Insert
          Grievance Officer Name], <code>grievance@[yourdomain.example]</code> · Acknowledgement
          within 24 hours; resolution target within 15 days.
        </li>
        <li>
          <strong>Registered Business &amp; Postal Address:</strong> [Insert Legal Entity Name,
          Street Address, City, State, Postal/PIN Code, India]
        </li>
      </ul>

      <h2>Send a Verified Inquiry</h2>
      {refId && (
        <div
          role="status"
          className="rounded-xl border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-3.5 text-xs text-[var(--color-text-primary)]"
        >
          Submitted successfully. Reference ID: <code className="font-mono">{refId}</code>
        </div>
      )}

      <form onSubmit={submitForm} className="space-y-3.5 pt-1">
        <div>
          <Label htmlFor="contact-cat">Category</Label>
          <select
            id="contact-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
          >
            <option value="support">General Support</option>
            <option value="privacy">Privacy / GDPR / DPDP Data Request</option>
            <option value="grievance">Grievance / Safety Escalation</option>
            <option value="dmca">DMCA Copyright Notice / Counter-Notice</option>
            <option value="billing">Billing &amp; Refund Request</option>
          </select>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="contact-name">Your Name</Label>
            <Input
              id="contact-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={80}
              className="mt-1 min-h-[44px]"
            />
          </div>
          <div>
            <Label htmlFor="contact-email">Reply Email</Label>
            <Input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={255}
              className="mt-1 min-h-[44px]"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="contact-subject">Subject</Label>
          <Input
            id="contact-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            minLength={3}
            maxLength={160}
            className="mt-1 min-h-[44px]"
          />
        </div>

        <div>
          <Label htmlFor="contact-msg">Message</Label>
          <Textarea
            id="contact-msg"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            minLength={10}
            maxLength={4000}
            rows={4}
            className="mt-1 text-base"
          />
        </div>

        <Button
          type="submit"
          disabled={busy}
          className="tap-spring min-h-[46px] px-6 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold"
        >
          {busy ? "Sending securely..." : "Submit inquiry"}
        </Button>
      </form>
    </LegalDocumentLayout>
  );
}
