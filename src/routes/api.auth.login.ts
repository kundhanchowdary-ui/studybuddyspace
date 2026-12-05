import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  getClientIp,
  getRequestId,
  handleCorsPreflight,
  hashIp,
  jsonError,
  jsonSuccess,
  parseJsonBody,
  sha256Hex,
} from "@/server/http";
import {
  enforceOriginCsrf,
  enforceRateLimit,
  getSupabaseAdmin,
  getSupabaseAnonServer,
  logSecurityEvent,
  recordUserSession,
} from "@/server/security";

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(72),
});

async function equalizeTiming(startedAt: number, minMs = 180) {
  const elapsed = Date.now() - startedAt;
  if (elapsed < minMs) {
    await new Promise((r) => setTimeout(r, minMs - elapsed));
  }
}

export const Route = createFileRoute("/api/auth/login")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      POST: async ({ request }) => {
        const startedAt = Date.now();
        const requestId = getRequestId(request);
        const csrfErr = await enforceOriginCsrf(request, requestId);
        if (csrfErr) return csrfErr;

        const ipHash = await hashIp(getClientIp(request));
        const ipLimit = await enforceRateLimit({
          request,
          requestId,
          scope: "auth_login_ip",
          identifier: ipHash,
          limit: 15,
          windowSeconds: 900,
        });
        if (ipLimit) return ipLimit;

        const bodyRes = await parseJsonBody(request, requestId, loginSchema, 4096);
        if (!bodyRes.ok) return bodyRes.response;

        const normalizedEmail = bodyRes.data.email.toLowerCase();
        const emailHash = (await sha256Hex(normalizedEmail)).slice(0, 16);

        const acctLimit = await enforceRateLimit({
          request,
          requestId,
          scope: "auth_login_user",
          identifier: emailHash,
          limit: 8,
          windowSeconds: 900,
        });
        if (acctLimit) return acctLimit;

        try {
          const anon = getSupabaseAnonServer();
          const { data, error } = await anon.auth.signInWithPassword({
            email: normalizedEmail,
            password: bodyRes.data.password,
          });

          if (error || !data?.session || !data?.user) {
            await logSecurityEvent({
              eventType: "auth_login_failed",
              ipHash,
              requestId,
              meta: { emailHash },
            });
            await equalizeTiming(startedAt);
            return jsonError(request, requestId, 401, "UNAUTHORIZED", "Invalid email or password.");
          }

          await recordUserSession({
            userId: data.user.id,
            accessToken: data.session.access_token,
            ipHash,
            userAgent: request.headers.get("user-agent"),
          });

          let mfaEnrolled = false;
          try {
            const admin = getSupabaseAdmin();
            const { data: factors } = await admin.auth.admin.mfa.listFactors({
              userId: data.user.id,
            });
            mfaEnrolled = Boolean(factors?.factors?.some((f) => f.status === "verified"));
          } catch {
            mfaEnrolled = false;
          }

          await logSecurityEvent({
            userId: data.user.id,
            eventType: "auth_login_success",
            ipHash,
            requestId,
            meta: { mfaEnrolled },
          });

          await equalizeTiming(startedAt);
          return jsonSuccess(request, requestId, {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_in: data.session.expires_in,
            mfaEnrolled,
          });
        } catch {
          await equalizeTiming(startedAt);
          return jsonError(request, requestId, 401, "UNAUTHORIZED", "Invalid email or password.");
        }
      },
    },
  },
});
