import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Cookie, Settings2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CookieConsentState {
  version: number;
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = "sb_cookie_consent_v1";
const OPEN_EVENT = "sb-open-cookie-settings";

export function openCookiePreferences() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

export function getStoredCookieConsent(): CookieConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (parsed.version !== 1 || typeof parsed.analytics !== "boolean") return null;
    return {
      version: 1,
      necessary: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

function saveConsent(preferences: boolean, analytics: boolean): CookieConsentState {
  const next: CookieConsentState = {
    version: 1,
    necessary: true,
    preferences,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota restrictions cleanly
  }
  return next;
}

export function CookieConsentBanner() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [bannerVisible, setBannerVisible] = useState(false);
  // Strict opt-in defaults: optional toggles are NEVER pre-checked
  const [preferences, setPreferences] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const existing = getStoredCookieConsent();
    if (!existing) {
      setBannerVisible(true);
    } else {
      setPreferences(existing.preferences);
      setAnalytics(existing.analytics);
    }

    const onOpenModal = () => {
      const current = getStoredCookieConsent();
      if (current) {
        setPreferences(current.preferences);
        setAnalytics(current.analytics);
      } else {
        setPreferences(false);
        setAnalytics(false);
      }
      dialogRef.current?.showModal();
    };

    window.addEventListener(OPEN_EVENT, onOpenModal);
    return () => window.removeEventListener(OPEN_EVENT, onOpenModal);
  }, []);

  const acceptAll = () => {
    saveConsent(true, true);
    setPreferences(true);
    setAnalytics(true);
    setBannerVisible(false);
    dialogRef.current?.close();
  };

  const rejectOptional = () => {
    saveConsent(false, false);
    setPreferences(false);
    setAnalytics(false);
    setBannerVisible(false);
    dialogRef.current?.close();
  };

  const saveCustom = () => {
    saveConsent(preferences, analytics);
    setBannerVisible(false);
    dialogRef.current?.close();
  };

  return (
    <>
      {bannerVisible && (
        <aside
          aria-label="Cookie and privacy consent"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 sm:p-5 shadow-lg animate-fade-up"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Cookie className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>Your privacy &amp; cookie choices</span>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                We use essential cookies for sign-in, CSRF protection, and age-gate safety. Optional
                preferences &amp; privacy-friendly analytics are turned off unless you choose to
                enable them. Read our{" "}
                <Link to="/cookies" className="text-[var(--color-primary)] underline">
                  Cookie Policy
                </Link>{" "}
                and{" "}
                <Link to="/privacy" className="text-[var(--color-primary)] underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={openCookiePreferences}
                className="min-h-[44px] px-3.5 text-xs"
              >
                <Settings2 className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                Manage
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={rejectOptional}
                className="min-h-[44px] px-3.5 text-xs"
              >
                Reject optional
              </Button>
              <Button
                type="button"
                onClick={acceptAll}
                className="min-h-[44px] px-4 text-xs bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white"
              >
                Accept all
              </Button>
            </div>
          </div>
        </aside>
      )}

      {/* Native accessible <dialog> with top-layer focus & Esc/backdrop close */}
      <dialog
        ref={dialogRef}
        aria-labelledby="cookie-prefs-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            dialogRef.current?.close();
          }
        }}
        className="m-auto w-[min(92vw,32rem)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 text-[var(--color-text-primary)] shadow-xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="cookie-prefs-title"
                className="text-lg font-bold flex items-center gap-2 text-[var(--color-text-primary)]"
              >
                <Shield className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                Cookie Preferences
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                Control optional cookies and storage. Session replay is permanently disabled.
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-[40px] min-w-[40px] rounded-lg border border-[var(--color-border)] text-xs font-medium hover:bg-[var(--color-bg)]"
              aria-label="Close cookie preferences"
            >
              Close
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-[var(--color-text-primary)]">
                  Strictly Necessary Cookies
                </div>
                <p className="text-[var(--color-text-secondary)] mt-0.5">
                  Required for authentication, CSRF security tokens (`__Host-sb_csrf`), and COPPA
                  age-gate lock (`__Host-sb_age_lock`). Cannot be disabled.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[var(--color-success)] shrink-0">
                Always active
              </span>
            </div>

            <label className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <div className="font-semibold text-[var(--color-text-primary)]">
                  Workspace Layout Preferences
                </div>
                <p className="text-[var(--color-text-secondary)] mt-0.5">
                  Remembers your sidebar collapsed state (`sidebar_state`) across visits.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences}
                onChange={(e) => setPreferences(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[var(--color-primary)] shrink-0"
              />
            </label>

            <label className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <div className="font-semibold text-[var(--color-text-primary)]">
                  Optional Aggregate Analytics
                </div>
                <p className="text-[var(--color-text-secondary)] mt-0.5">
                  Privacy-preserving feature reliability counters (zero ad trackers, zero
                  third-party profiling).
                </p>
              </div>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[var(--color-primary)] shrink-0"
              />
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
            <Button
              type="button"
              variant="outline"
              onClick={rejectOptional}
              className="min-h-[44px] text-xs"
            >
              Reject optional
            </Button>
            <Button
              type="button"
              onClick={saveCustom}
              className="min-h-[44px] text-xs bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white"
            >
              Save choices
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
