import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  buildHardenedCookie,
  getClientIp,
  getRequestId,
  handleCorsPreflight,
  hashIp,
  jsonError,
  jsonSuccess,
  parseJsonBody,
  readCookie,
  sanitizeText,
  sha256Hex,
} from "@/server/http";
import {
  checkPasswordBreachedHibp,
  enforceOriginCsrf,
  enforceRateLimit,
  getSupabaseAnonServer,
  logSecurityEvent,
} from "@/server/security";
import { validatePasswordStrength } from "@/utils/sanitize";

const signupSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(72),
  fullName: z.string().max(60).optional().default(""),
  birthMonth: z.number().int().min(0).max(11),
  birthYear: z.number().int().min(1920).max(new Date().getFullYear()),
  termsAccepted: z.literal(true),
  marketingOptIn: z.boolean().optional().default(false),
  redirectTo: z.string().max(256).optional(),
});

function isServerAtLeast13(monthIdx: number, year: number): boolean {
  const now = new Date();
  let age = now.getFullYear() - year;
  if (now.getMonth() < monthIdx) age -= 1;
  return age >= 13;
}

export const Route = createFileRoute("/api/auth/signup")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrfErr = await enforceOriginCsrf(request, requestId);
        if (csrfErr) return csrfErr;

        const ipHash = await hashIp(getClientIp(request));
        const ipLimit = await enforceRateLimit({
          request,
          requestId,
          scope: "auth_signup_ip",
          identifier: ipHash,
          limit: 10,
          windowSeconds: 900,
        });
        if (ipLimit) return ipLimit;

        if (readCookie(request, "sb_age_lock") === "1") {
          return jsonError(
            request,
            requestId,
            403,
            "FORBIDDEN",
            "Account creation is currently unavailable on this browser.",
          );
        }

        const bodyRes = await parseJsonBody(request, requestId, signupSchema, 4096);
        if (!bodyRes.ok) return bodyRes.response;

        const { email, password, fullName, birthMonth, birthYear, marketingOptIn, redirectTo } =
          bodyRes.data;

        if (!isServerAtLeast13(birthMonth, birthYear)) {
          await logSecurityEvent({
            eventType: "auth_signup_age_blocked",
            ipHash,
            requestId,
          });
          const ageCookie = buildHardenedCookie("sb_age_lock", "1", request, {
            maxAgeSeconds: 86400,
            sameSite: "Lax",
            httpOnly: true,
          });
          return jsonError(
            request,
            requestId,
            403,
            "FORBIDDEN",
            "We're sorry, you are not eligible to create an independent account right now.",
            undefined,
            { "Set-Cookie": ageCookie },
          );
        }

        const strengthErr = validatePasswordStrength(password);
        if (strengthErr) {
          return jsonError(request, requestId, 422, "VALIDATION_ERROR", strengthErr);
        }

        const hibp = await checkPasswordBreachedHibp(password);
        if (hibp.breached) {
          return jsonError(
            request,
            requestId,
            422,
            "VALIDATION_ERROR",
            "This password appeared in a known public data breach. Choose a stronger unique password.",
          );
        }

        const normalizedEmail = email.toLowerCase();
        const emailHash = (await sha256Hex(normalizedEmail)).slice(0, 16);
        const userLimit = await enforceRateLimit({
          request,
          requestId,
          scope: "auth_signup_user",
          identifier: emailHash,
          limit: 5,
          windowSeconds: 3600,
        });
        if (userLimit) return userLimit;

        try {
          const anon = getSupabaseAnonServer();
          const reqOrigin = new URL(request.url).origin;
          const safeNext =
            redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
              ? redirectTo
              : "/dashboard";

          await anon.auth.signUp({
            email: normalizedEmail,
            password,
            options: {
              emailRedirectTo: `${reqOrigin}${safeNext}`,
              data: {
                full_name: sanitizeText(fullName, 60) || normalizedEmail.split("@")[0],
                age_attested_13_plus: true,
                marketing_opt_in: marketingOptIn,
              },
            },
          });

          await logSecurityEvent({
            eventType: "auth_signup_requested",
            ipHash,
            requestId,
            meta: { emailHash, hibpChecked: hibp.checked },
          });

          // Uniform anti-enumeration response regardless of existing account status
          return jsonSuccess(
            request,
            requestId,
            {
              ok: true,
              message: "Account verification email sent if eligible. Check your inbox.",
            },
            202,
          );
        } catch {
          return jsonSuccess(
            request,
            requestId,
            {
              ok: true,
              message: "Account verification email sent if eligible. Check your inbox.",
            },
            202,
          );
        }
      },
    },
  },
});
