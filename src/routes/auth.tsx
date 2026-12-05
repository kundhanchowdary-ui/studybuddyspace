import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { getSafeRedirect } from "@/config/study";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LiquidTabs } from "@/components/LiquidTabs";
import { toast } from "sonner";
import { Eye, EyeOff, ArrowLeft, Sparkles } from "lucide-react";

const searchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — Study Buddy" },
      { name: "description", content: "Sign in or create your Study Buddy account." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const emailSchema = z.string().trim().email("Enter a valid email address").max(255);
const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(72);

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 85 }, (_, idx) => String(CURRENT_YEAR - idx));

function hasAgeLockCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split(";").some((c) => c.trim().startsWith("sb_age_lock=1"));
}

function setAgeLockCookie() {
  if (typeof document === "undefined") return;
  document.cookie = "sb_age_lock=1; Path=/; Max-Age=86400; SameSite=Lax";
}

function isAtLeast13(monthStr: string, yearStr: string): boolean {
  const monthIdx = MONTHS.indexOf(monthStr);
  const year = Number(yearStr);
  if (monthIdx < 0 || !year) return false;
  const now = new Date();
  let age = now.getFullYear() - year;
  if (now.getMonth() < monthIdx) age -= 1;
  return age >= 13;
}

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const safeRedirect = getSafeRedirect(search.redirect, "/dashboard");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [name, setName] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [ageBlocked, setAgeBlocked] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [resetMode, setResetMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    form?: string;
  }>({});

  useEffect(() => {
    setAgeBlocked(hasAgeLockCookie());
  }, []);

  useEffect(() => {
    if (!loading && user) navigate({ to: safeRedirect as never });
  }, [user, loading, navigate, safeRedirect]);

  const validateField = (field: "email" | "password", val: string) => {
    const schema = field === "email" ? emailSchema : passwordSchema;
    const res = schema.safeParse(val);
    setFieldErrors((prev) => ({
      ...prev,
      [field]: res.success ? undefined : res.error.issues[0]?.message,
    }));
  };

  const handleEmail = async (mode: "signin" | "signup") => {
    const eRes = emailSchema.safeParse(email);
    const pRes = passwordSchema.safeParse(password);
    if (!eRes.success || !pRes.success) {
      setFieldErrors({
        email: eRes.success ? undefined : eRes.error.issues[0]?.message,
        password: pRes.success ? undefined : pRes.error.issues[0]?.message,
      });
      return;
    }

    if (mode === "signup") {
      if (ageBlocked) {
        setFieldErrors({ form: "Account creation is currently unavailable on this browser." });
        return;
      }
      if (!birthMonth || !birthYear) {
        setFieldErrors({ form: "Please select your birth month and year." });
        return;
      }
      if (!isAtLeast13(birthMonth, birthYear)) {
        setAgeLockCookie();
        setAgeBlocked(true);
        setFieldErrors({
          form: "We're sorry, you are not eligible to create an independent account right now.",
        });
        return;
      }
      if (!termsAccepted) {
        setFieldErrors({
          form: "Please accept the Terms of Service and Privacy Policy to continue.",
        });
        return;
      }
    }

    setFieldErrors({});
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: eRes.data,
          password: pRes.data,
          options: {
            emailRedirectTo: `${window.location.origin}${safeRedirect}`,
            data: {
              full_name: name.trim().slice(0, 60) || eRes.data.split("@")[0],
              age_attested_13_plus: true,
              marketing_opt_in: marketingOptIn,
            },
          },
        });
        if (error) throw error;
        toast.success("Account created! Check your inbox to verify your email.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: eRes.data,
          password: pRes.data,
        });
        if (error) {
          // Consistent anti-enumeration error message
          setFieldErrors({ form: "Invalid email or password." });
          return;
        }
        toast.success("Welcome back!");
      }
    } catch {
      setFieldErrors({
        form:
          mode === "signin"
            ? "Invalid email or password."
            : "Unable to complete registration. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    const eRes = emailSchema.safeParse(email);
    if (!eRes.success) {
      setFieldErrors({ email: eRes.error.issues[0]?.message });
      return;
    }
    setBusy(true);
    try {
      await supabase.auth.resetPasswordForEmail(eRes.data, {
        redirectTo: `${window.location.origin}/auth`,
      });
      // Consistent anti-enumeration response
      toast.success("If an account with that email exists, a reset link was sent.");
      setResetMode(false);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}${safeRedirect}` },
      });
      if (error) throw error;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Google sign in failed");
      setBusy(false);
    }
  };

  return (
    <main
      id="main-content"
      className="min-h-dvh flex flex-col items-center justify-center p-4 sm:p-6 bg-[var(--color-bg)]"
    >
      <div className="w-full max-w-md mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="tap-spring inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to home
        </Link>
        <div className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
          <Sparkles className="w-3.5 h-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <span>Free forever workspace</span>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md hig-card-elevated p-5 sm:p-8 animate-fade-up">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] text-white grid place-items-center font-bold text-sm shrink-0">
            SB
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold leading-tight">
              {resetMode
                ? "Reset your password"
                : authMode === "signup"
                  ? "Create your account"
                  : "Welcome back"}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
              {resetMode
                ? "Enter your email and we will send a recovery link."
                : authMode === "signup"
                  ? "Join peers, AI Socratic hints, and Focus sprints."
                  : "Sign in to pick up right where you left off."}
            </p>
          </div>
        </div>

        {fieldErrors.form && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-4 p-3 rounded-lg border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]"
          >
            {fieldErrors.form}
          </div>
        )}

        {resetMode ? (
          <div className="space-y-4">
            <div>
              <Label htmlFor="reset-email">Email</Label>
              <Input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => validateField("email", email)}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? "reset-email-err" : undefined}
                className="mt-1.5 min-h-[44px]"
              />
              {fieldErrors.email && (
                <p
                  id="reset-email-err"
                  aria-live="polite"
                  className="text-xs text-[var(--color-danger)] mt-1"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>
            <Button
              disabled={busy}
              onClick={handlePasswordReset}
              className="w-full min-h-[44px] bg-[var(--color-primary)] text-white"
            >
              {busy ? "Sending..." : "Send reset link"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setResetMode(false)}
              className="w-full min-h-[44px]"
            >
              Back to sign in
            </Button>
          </div>
        ) : (
          <>
            <Button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              variant="outline"
              className="tap-spring w-full min-h-[46px] mb-4 rounded-xl border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface)] font-medium transition-all"
            >
              <svg className="w-4 h-4 mr-2.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              {authMode === "signup" ? "Sign up with Google" : "Continue with Google"}
            </Button>

            <div className="flex items-center gap-3 my-4" aria-hidden="true">
              <div className="flex-1 h-px bg-[var(--color-border)]" />
              <span className="text-xs text-[var(--color-text-secondary)]">or with email</span>
              <div className="flex-1 h-px bg-[var(--color-border)]" />
            </div>

            <div className="mb-5 flex justify-center">
              <LiquidTabs
                ariaLabel="Authentication mode"
                value={authMode}
                onChange={(mode) => {
                  setAuthMode(mode);
                  setFieldErrors({});
                }}
                options={[
                  { id: "signin", label: "Sign in" },
                  { id: "signup", label: "Sign up" },
                ]}
              />
            </div>

            {authMode === "signin" ? (
              <div key="signin-pane" className="space-y-4 animate-fade-up">
                <div>
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => validateField("email", email)}
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={fieldErrors.email ? "signin-email-err" : undefined}
                    className="mt-1.5 min-h-[44px]"
                  />
                  {fieldErrors.email && (
                    <p
                      id="signin-email-err"
                      aria-live="polite"
                      className="text-xs text-[var(--color-danger)] mt-1"
                    >
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="signin-password">Password</Label>
                    <button
                      type="button"
                      onClick={() => setResetMode(true)}
                      className="text-xs font-medium text-[var(--color-primary)] hover:underline min-h-[32px]"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <Input
                      id="signin-password"
                      type={showPass ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => validateField("password", password)}
                      aria-invalid={!!fieldErrors.password}
                      aria-describedby={fieldErrors.password ? "signin-pass-err" : undefined}
                      className="pr-12 min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? "Hide password" : "Show password"}
                      className="tap-spring absolute right-0 top-0 w-11 h-11 grid place-items-center text-[var(--color-text-secondary)]"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p
                      id="signin-pass-err"
                      aria-live="polite"
                      className="text-xs text-[var(--color-danger)] mt-1"
                    >
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <Button
                  disabled={busy}
                  onClick={() => handleEmail("signin")}
                  className="tap-spring w-full min-h-[46px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold"
                >
                  {busy ? "Signing in..." : "Sign in"}
                </Button>
              </div>
            ) : (
              <div key="signup-pane" className="space-y-4 animate-fade-up">
                <div>
                  <Label htmlFor="signup-name">Display name</Label>
                  <Input
                    id="signup-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                    className="mt-1.5 min-h-[44px]"
                  />
                </div>

                <div>
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => validateField("email", email)}
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={fieldErrors.email ? "signup-email-err" : undefined}
                    className="mt-1.5 min-h-[44px]"
                  />
                  {fieldErrors.email && (
                    <p
                      id="signup-email-err"
                      aria-live="polite"
                      className="text-xs text-[var(--color-danger)] mt-1"
                    >
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="signup-password">Password (min 8 characters)</Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="signup-password"
                      type={showPass ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => validateField("password", password)}
                      aria-invalid={!!fieldErrors.password}
                      aria-describedby={fieldErrors.password ? "signup-pass-err" : undefined}
                      className="pr-12 min-h-[44px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? "Hide password" : "Show password"}
                      className="tap-spring absolute right-0 top-0 w-11 h-11 grid place-items-center text-[var(--color-text-secondary)]"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p
                      id="signup-pass-err"
                      aria-live="polite"
                      className="text-xs text-[var(--color-danger)] mt-1"
                    >
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                {/* Neutral COPPA Age Gate (no pre-selected adult year, no <13 hint) */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="birth-month">Birth month</Label>
                    <select
                      id="birth-month"
                      value={birthMonth}
                      onChange={(e) => setBirthMonth(e.target.value)}
                      className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
                    >
                      <option value="">Month</option>
                      {MONTHS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="birth-year">Birth year</Label>
                    <select
                      id="birth-year"
                      value={birthYear}
                      onChange={(e) => setBirthYear(e.target.value)}
                      className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
                    >
                      <option value="">Year</option>
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <label className="flex items-start gap-2.5 text-xs text-[var(--color-text-secondary)] cursor-pointer min-h-[32px]">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[var(--color-primary)]"
                    />
                    <span>I agree to the Terms of Service and Privacy Policy.</span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-[var(--color-text-secondary)] cursor-pointer min-h-[32px]">
                    <input
                      type="checkbox"
                      checked={marketingOptIn}
                      onChange={(e) => setMarketingOptIn(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[var(--color-primary)]"
                    />
                    <span>Send me occasional study tips and product updates (optional).</span>
                  </label>
                </div>

                <Button
                  disabled={busy || ageBlocked}
                  onClick={() => handleEmail("signup")}
                  className="tap-spring w-full min-h-[46px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold"
                >
                  {busy ? "Creating account..." : "Create account"}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
