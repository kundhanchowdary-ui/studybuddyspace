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

const signUploadSchema = z.object({
  fileName: z.string().min(1).max(120),
  mimeType: z.enum(["application/pdf", "image/png", "image/jpeg", "image/webp"]),
  sizeBytes: z
    .number()
    .int()
    .min(1)
    .max(25 * 1024 * 1024),
});

export const Route = createFileRoute("/api/uploads/sign")({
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
          scope: "uploads_sign",
          identifier: authRes.auth.userId,
          limit: 20,
          windowSeconds: 60,
        });
        if (limited) return limited;

        const body = await parseJsonBody(request, requestId, signUploadSchema);
        if (!body.ok) return body.response;

        const safeName = sanitizeText(body.data.fileName, 120).replace(/[^a-zA-Z0-9._-]/g, "_");
        const storagePath = `${authRes.auth.userId}/${crypto.randomUUID()}-${safeName}`;

        try {
          const admin = getSupabaseAdmin();

          const { data: signed, error: signErr } = await admin.storage
            .from("study-uploads")
            .createSignedUploadUrl(storagePath);

          if (signErr || !signed) {
            return jsonError(
              request,
              requestId,
              400,
              "BAD_REQUEST",
              "Storage bucket 'study-uploads' is not initialized or upload signing failed.",
            );
          }

          const { data: fileRow, error: insertErr } = await admin
            .from("uploaded_files")
            .insert({
              user_id: authRes.auth.userId,
              file_name: safeName,
              mime_type: body.data.mimeType,
              size_bytes: body.data.sizeBytes,
              storage_path: storagePath,
              scan_status: "pending",
            })
            .select("id, storage_path, scan_status")
            .single();

          if (insertErr) throw insertErr;

          await admin.from("background_jobs").insert({
            job_type: "scan_uploaded_file",
            payload_json: { fileId: fileRow.id, storagePath },
          });

          return jsonSuccess(
            request,
            requestId,
            {
              fileId: fileRow.id,
              storagePath,
              signedUrl: signed.signedUrl,
              token: signed.token,
            },
            201,
          );
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Unable to prepare signed upload URL.",
          );
        }
      },
    },
  },
});
