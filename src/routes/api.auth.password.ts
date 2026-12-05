import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  getRequestId,
  handleCorsPreflight,
  jsonError,
  jsonSuccess,
  parseJsonBody,
} from "@/server/http";
import {
  checkPasswordBreachedHibp,
  enforceOriginCsrf,
  enforceRateLimit,
  getSupabaseAdmin,
  logSecurityEvent,
  requireAuth,
} from "@/server/security";
import { validatePasswordStrength } from "@/utils/sanitize";

const changePasswordSchema = z.object({
  newPassword: z.string().min(8).max(72),
});

export const Route = createFileRoute("/api/auth/password")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrfErr = await enforceOriginCsrf(request, requestId);
        if (csrfErr) return csrfErr;

        const authRes = await requireAuth(request, requestId, {
          requireAal2IfEnrolled: true,
        });
        if (!authRes.ok) return authRes.response;

        const rateErr = await enforceRateLimit({
          request,
          requestId,
          scope: "auth_password_change",
          identifier: authRes.auth.userId,
          limit: 5,
          windowSeconds: 900,
        });
        if (rateErr) return rateErr;

        const bodyRes = await parseJsonBody(request, requestId, changePasswordSchema, 2048);
        if (!bodyRes.ok) return bodyRes.response;

        const strengthErr = validatePasswordStrength(bodyRes.data.newPassword);
        if (strengthErr) {
          return jsonError(request, requestId, 422, "VALIDATION_ERROR", strengthErr);
        }

        const hibp = await checkPasswordBreachedHibp(bodyRes.data.newPassword);
        if (hibp.breached) {
          return jsonError(
            request,
            requestId,
            422,
            "VALIDATION_ERROR",
            "This password appeared in a public breach. Choose a different password.",
          );
        }

        try {
          const admin = getSupabaseAdmin();
          const { error: updErr } = await admin.auth.admin.updateUserById(authRes.auth.userId, {
            password: bodyRes.data.newPassword,
          });
          if (updErr) throw updErr;

          // Invalidate ALL active sessions & refresh tokens globally on password change
          await admin.auth.admin.signOut(authRes.auth.accessToken, "global").catch(() => {});
          await admin.from("user_sessions").delete().eq("user_id", authRes.auth.userId);

          await logSecurityEvent({
            userId: authRes.auth.userId,
            eventType: "password_changed_sessions_revoked",
            ipHash: authRes.auth.ipHash,
            requestId,
          });

          return jsonSuccess(request, requestId, {
            updated: true,
            sessionsRevoked: true,
          });
        } catch {
          return jsonError(request, requestId, 500, "INTERNAL_ERROR", "Failed to update password.");
        }
      },
    },
  },
});
