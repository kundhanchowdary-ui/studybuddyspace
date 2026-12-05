import { Link } from "@tanstack/react-router";
import { openCookiePreferences } from "@/components/CookieConsentBanner";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-8 px-4 sm:px-6 lg:px-10 text-xs text-[var(--color-text-secondary)]">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="font-semibold text-[var(--color-text-primary)]">Study Buddy</div>
          <p>
            Calm, distraction-free study workspace. Informational compliance templates — seek legal
            review before commercial launch.
          </p>
        </div>

        <nav
          aria-label="Footer and legal links"
          className="flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <Link to="/about" className="hover:text-[var(--color-text-primary)] py-1">
            About
          </Link>
          <Link to="/contact" className="hover:text-[var(--color-text-primary)] py-1">
            Contact &amp; Grievance
          </Link>
          <Link to="/privacy" className="hover:text-[var(--color-text-primary)] py-1">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-[var(--color-text-primary)] py-1">
            Terms
          </Link>
          <Link to="/cookies" className="hover:text-[var(--color-text-primary)] py-1">
            Cookies
          </Link>
          <Link to="/refunds" className="hover:text-[var(--color-text-primary)] py-1">
            Refunds
          </Link>
          <Link to="/disclaimer" className="hover:text-[var(--color-text-primary)] py-1">
            Disclaimer &amp; DMCA
          </Link>
          <button
            type="button"
            onClick={openCookiePreferences}
            className="text-[var(--color-primary)] font-medium hover:underline py-1"
          >
            Manage Cookies
          </button>
        </nav>
      </div>
    </footer>
  );
}
