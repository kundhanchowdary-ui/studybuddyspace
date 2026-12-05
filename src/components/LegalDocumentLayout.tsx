import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowLeft, Shield } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";

const LEGAL_NAV = [
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/terms", label: "Terms & Conditions" },
  { to: "/cookies", label: "Cookie Policy" },
  { to: "/refunds", label: "Refunds & Cancellation" },
  { to: "/disclaimer", label: "Disclaimer & DMCA" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact & Grievance" },
] as const;

export function LegalDocumentLayout({
  title,
  subtitle,
  effectiveDate = "December 5, 2026",
  version = "v1.3",
  children,
}: {
  title: string;
  subtitle: string;
  effectiveDate?: string;
  version?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur-md">
        <div className="px-4 sm:px-6 lg:px-10 h-16 max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          <Link
            to="/"
            className="tap-spring inline-flex items-center gap-2 text-sm font-semibold min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4 text-[var(--color-text-secondary)]" aria-hidden="true" />
            <span className="w-7 h-7 rounded-lg bg-[var(--color-primary)] text-white grid place-items-center text-xs font-bold">
              SB
            </span>
            <span>Study Buddy</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/auth"
              className="tap-spring inline-flex items-center justify-center min-h-[44px] px-4 rounded-full bg-[var(--color-primary)] text-white text-xs sm:text-sm font-semibold hover:bg-[var(--color-primary-hover)]"
            >
              Open workspace
            </Link>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 px-4 sm:px-6 lg:px-10 py-8 sm:py-12 max-w-[1160px] mx-auto w-full grid lg:grid-cols-[240px_1fr] gap-8 items-start"
      >
        <aside aria-label="Legal and company pages" className="space-y-2 lg:sticky lg:top-24">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] px-2.5">
            Trust &amp; Legal Center
          </div>
          <nav className="flex flex-wrap lg:flex-col gap-1">
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to as never}
                activeProps={{
                  className:
                    "bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-semibold border-[var(--color-primary)]/25",
                }}
                className="px-3 py-2 rounded-lg text-xs sm:text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface)] border border-transparent transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        <article className="hig-card-elevated p-5 sm:p-8 lg:p-10 space-y-6 max-w-[72ch]">
          <header className="space-y-2 pb-5 border-b border-[var(--color-border)]">
            <div className="inline-flex items-center gap-2 text-xs text-[var(--color-primary)] font-medium">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Effective {effectiveDate} · {version}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{subtitle}</p>
          </header>

          <div className="space-y-5 text-sm leading-relaxed text-[var(--color-text-primary)] [&_h2]:text-lg [&_h2]:font-bold [&_h2]:pt-2 [&_h3]:text-sm [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_p]:text-[var(--color-text-secondary)] [&_li]:text-[var(--color-text-secondary)]">
            {children}
          </div>

          <aside className="rounded-xl border border-[var(--color-warning)]/35 bg-[var(--color-warning)]/8 p-4 text-xs text-[var(--color-text-secondary)] leading-relaxed">
            <strong className="text-[var(--color-text-primary)]">Informational Notice:</strong> We
            are not lawyers; this document is an informational compliance template, not formal legal
            advice. Have a qualified attorney review entity details, jurisdictional terms, and
            policies before commercial launch.
          </aside>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
