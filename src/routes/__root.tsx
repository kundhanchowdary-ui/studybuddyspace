import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth";
import { OfflineProvider } from "@/hooks/useOfflineSync";
import { PomodoroProvider } from "@/hooks/usePomodoro";
import { Toaster } from "@/components/ui/sonner";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";
import { SITE_URL } from "@/config/study";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4"
    >
      <div className="max-w-md text-center hig-card-elevated p-8 animate-pop-spring">
        <p className="text-sm font-semibold text-[var(--color-primary)]">404</p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">Page not found</h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          The study page or shared note link you requested does not exist or was made private.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="tap-spring inline-flex items-center justify-center min-h-[44px] rounded-full bg-[var(--color-primary)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)]"
          >
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}

function ErrorFallbackComponent({ error }: { error: Error }) {
  return (
    <main
      id="main-content"
      className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4"
    >
      <div className="max-w-md text-center hig-card-elevated p-8 animate-pop-spring">
        <p className="text-sm font-semibold text-[var(--color-danger)]">500</p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          {import.meta.env.DEV
            ? error.message
            : "An unexpected error occurred. Please reload the page."}
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="tap-spring inline-flex items-center justify-center min-h-[44px] rounded-full bg-[var(--color-primary)] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Reload page
          </button>
        </div>
      </div>
    </main>
  );
}

function PendingRouteSkeleton() {
  return (
    <div
      className="min-h-screen p-6 max-w-5xl mx-auto space-y-4"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="h-10 w-56 rounded-lg bg-[var(--color-surface)] animate-pulse" />
      <div className="h-32 w-full rounded-xl bg-[var(--color-surface)] animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="h-28 rounded-xl bg-[var(--color-surface)] animate-pulse" />
        <div className="h-28 rounded-xl bg-[var(--color-surface)] animate-pulse" />
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#f8f9fa" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { title: "Study Buddy — Notes, PDFs & AI Study Partner" },
      {
        name: "description",
        content:
          "Organize chapter notes, annotate PDFs, get progressive AI hints, plan study blocks, and stay consistent with peers.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Study Buddy — Notes, PDFs & AI Study Partner" },
      {
        property: "og:description",
        content:
          "Organize chapter notes, annotate PDFs, get progressive AI hints, and focus with same-chapter peers.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Study Buddy — Notes, PDFs & AI Study Partner" },
      {
        name: "twitter:description",
        content: "All-in-one interactive study workspace for students.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/icon.svg" },
      { rel: "canonical", href: SITE_URL },
    ],
    scripts: [
      { src: "https://js.puter.com/v2/", defer: true },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Study Buddy",
          url: SITE_URL,
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorFallbackComponent,
  pendingComponent: PendingRouteSkeleton,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light">
      <head>
        <HeadContent />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <OfflineProvider>
      <AuthProvider>
        <PomodoroProvider>
          <Outlet />
          <CookieConsentBanner />
          <Toaster richColors position="top-center" />
        </PomodoroProvider>
      </AuthProvider>
    </OfflineProvider>
  );
}
