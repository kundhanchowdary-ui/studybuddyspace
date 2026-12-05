import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  getClientIp,
  getRequestId,
  handleCorsPreflight,
  hashIp,
  jsonSuccess,
  parseJsonBody,
  sha256Hex,
} from "@/server/http";
import {
  enforceOriginCsrf,
  enforceRateLimit,
  getSupabaseAnonServer,
  logSecurityEvent,
} from "@/server/security";

const resetSchema = z.object({
  email: z.string().trim().email().max(255),
});

export const Route = createFileRoute("/api/auth/reset")({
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
          scope: "auth_reset_ip",
          identifier: ipHash,
          limit: 5,
          windowSeconds: 900,
        });
        if (ipLimit) return ipLimit;

        const bodyRes = await parseJsonBody(request, requestId, resetSchema, 2048);
        if (!bodyRes.ok) return bodyRes.response;

        const normalizedEmail = bodyRes.data.email.toLowerCase();
        const emailHash = (await sha256Hex(normalizedEmail)).slice(0, 16);

        const userLimit = await enforceRateLimit({
          request,
          requestId,
          scope: "auth_reset_user",
          identifier: emailHash,
          limit: 3,
          windowSeconds: 3600,
        });
        if (userLimit) return userLimit;

        try {
          const anon = getSupabaseAnonServer();
          const origin = new URL(request.url).origin;
          await anon.auth.resetPasswordForEmail(normalizedEmail, {
            redirectTo: `${origin}/auth?mode=recovery`,
          });
        } catch {
          // Suppress errors to prevent user enumeration
        }

        await logSecurityEvent({
          eventType: "password_reset_requested",
          ipHash,
          requestId,
          meta: { emailHash },
        });

        const elapsed = Date.now() - startedAt;
        if (elapsed < 180) {
          await new Promise((r) => setTimeout(r, 180 - elapsed));
        }

        return jsonSuccess(
          request,
          requestId,
          {
            ok: true,
            message: "If an account with that email exists, a reset link was sent.",
          },
          202,
        );
      },
    },
  },
});
