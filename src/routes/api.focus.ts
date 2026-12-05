import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  getRequestId,
  handleCorsPreflight,
  jsonError,
  jsonSuccess,
  parseJsonBody,
  sanitizeText,
} from "@/server/http";
import {
  enforceOriginCsrf,
  enforceRateLimit,
  getSupabaseAdmin,
  requireAuth,
} from "@/server/security";

const focusSchema = z.object({
  subject: z.string().max(60).optional().default(""),
  chapter: z.string().max(120).optional().default(""),
  durationMinutes: z.number().int().min(1).max(240),
});

export const Route = createFileRoute("/api/focus")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrf = await enforceOriginCsrf(request, requestId);
        if (csrf) return csrf;

        const authRes = await requireAuth(request, requestId);
        if (!authRes.ok) return authRes.response;

        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "focus_record",
          identifier: authRes.auth.userId,
          limit: 30,
          windowSeconds: 60,
        });
        if (limited) return limited;

        const body = await parseJsonBody(request, requestId, focusSchema);
        if (!body.ok) return body.response;

        try {
          const admin = getSupabaseAdmin();
          const { data, error } = await admin.rpc("record_focus_session", {
            p_user_id: authRes.auth.userId,
            p_subject: sanitizeText(body.data.subject, 60),
            p_chapter: sanitizeText(body.data.chapter, 120),
            p_duration_minutes: body.data.durationMinutes,
          });
          if (error) throw error;

          return jsonSuccess(
            request,
            requestId,
            { session: Array.isArray(data) ? data[0] : data },
            201,
          );
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Unable to record focus session.",
          );
        }
      },
    },
  },
});
