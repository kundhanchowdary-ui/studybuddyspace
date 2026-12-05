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
  sanitizeText,
} from "@/server/http";
import {
  enforceOriginCsrf,
  enforceRateLimit,
  getSupabaseAdmin,
  logSecurityEvent,
} from "@/server/security";

const contactSchema = z.object({
  category: z.enum(["support", "privacy", "grievance", "dmca", "billing"]),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(255),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(4000),
});

export const Route = createFileRoute("/api/contact")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrfErr = await enforceOriginCsrf(request, requestId);
        if (csrfErr) return csrfErr;

        const ipHash = await hashIp(getClientIp(request));
        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "contact_submit",
          identifier: ipHash,
          limit: 5,
          windowSeconds: 900,
        });
        if (limited) return limited;

        const bodyRes = await parseJsonBody(request, requestId, contactSchema, 16_384);
        if (!bodyRes.ok) return bodyRes.response;

        try {
          const admin = getSupabaseAdmin();

          let optionalUserId: string | null = null;
          const authHeader = request.headers.get("authorization");
          if (authHeader?.startsWith("Bearer ")) {
            const { data: uData } = await admin.auth.getUser(authHeader.slice(7).trim());
            optionalUserId = uData?.user?.id ?? null;
          }

          const { error } = await admin.from("contact_inquiries").insert({
            category: bodyRes.data.category,
            name: sanitizeText(bodyRes.data.name, 80),
            email: bodyRes.data.email.toLowerCase(),
            subject: sanitizeText(bodyRes.data.subject, 160),
            message: sanitizeText(bodyRes.data.message, 4000),
            user_id: optionalUserId,
            ip_hash: ipHash,
            request_id: requestId,
          });
          if (error) throw error;

          await logSecurityEvent({
            userId: optionalUserId,
            eventType: `contact_${bodyRes.data.category}_submitted`,
            ipHash,
            requestId,
          });

          return jsonSuccess(request, requestId, { ok: true, referenceId: requestId }, 201);
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Unable to submit inquiry right now.",
          );
        }
      },
    },
  },
});
