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
  enforceOriginCsrf,
  enforceRateLimit,
  getSupabaseAdmin,
  logSecurityEvent,
  requireAuth,
} from "@/server/security";

const DeleteAccountSchema = z.object({
  confirm: z.literal("DELETE"),
});

export const Route = createFileRoute("/api/account/delete")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrfErr = await enforceOriginCsrf(request, requestId);
        if (csrfErr) return csrfErr;

        const authRes = await requireAuth(request, requestId, {
          requireAal2ForAdmin: true,
          requireAal2IfEnrolled: true,
        });
        if (!authRes.ok) return authRes.response;

        const rateErr = await enforceRateLimit({
          request,
          requestId,
          scope: "account-delete",
          identifier: authRes.auth.userId,
          limit: 3,
          windowSeconds: 3600,
        });
        if (rateErr) return rateErr;

        const bodyRes = await parseJsonBody(request, requestId, DeleteAccountSchema, 4096);
        if (!bodyRes.ok) return bodyRes.response;

        try {
          const admin = getSupabaseAdmin();

          // Clean up uploaded avatar files first (best effort)
          const { data: avatarFiles } = await admin.storage
            .from("avatars")
            .list(authRes.auth.userId);
          if (avatarFiles && avatarFiles.length > 0) {
            await admin.storage
              .from("avatars")
              .remove(avatarFiles.map((f) => `${authRes.auth.userId}/${f.name}`));
          }

          await logSecurityEvent({
            userId: authRes.auth.userId,
            eventType: "account_deleted",
            ipHash: authRes.auth.ipHash,
            requestId,
          });

          const { error: delErr } = await admin.auth.admin.deleteUser(authRes.auth.userId);
          if (delErr) {
            return jsonError(
              request,
              requestId,
              500,
              "INTERNAL_ERROR",
              "Failed to delete account.",
            );
          }

          return jsonSuccess(request, requestId, { deleted: true }, 200, {
            "Clear-Site-Data": '"cookies", "storage"',
          });
        } catch {
          return jsonError(request, requestId, 500, "INTERNAL_ERROR", "Account deletion failed.");
        }
      },
    },
  },
});
