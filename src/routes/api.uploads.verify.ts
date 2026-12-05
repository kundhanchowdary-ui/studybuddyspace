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
import { scanUploadedBytes } from "@/server/uploadScanner";

const verifySchema = z.object({
  fileId: z.string().uuid(),
});

export const Route = createFileRoute("/api/uploads/verify")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrfErr = await enforceOriginCsrf(request, requestId);
        if (csrfErr) return csrfErr;

        const authRes = await requireAuth(request, requestId);
        if (!authRes.ok) return authRes.response;

        const rateErr = await enforceRateLimit({
          request,
          requestId,
          scope: "uploads_verify",
          identifier: authRes.auth.userId,
          limit: 30,
          windowSeconds: 60,
        });
        if (rateErr) return rateErr;

        const bodyRes = await parseJsonBody(request, requestId, verifySchema, 2048);
        if (!bodyRes.ok) return bodyRes.response;

        try {
          const admin = getSupabaseAdmin();
          const { data: fileRow, error: rowErr } = await admin
            .from("uploaded_files")
            .select("id, user_id, mime_type, size_bytes, storage_path")
            .eq("id", bodyRes.data.fileId)
            .maybeSingle();

          if (rowErr || !fileRow || fileRow.user_id !== authRes.auth.userId) {
            return jsonError(request, requestId, 404, "NOT_FOUND", "Uploaded file record missing.");
          }

          const { data: blob, error: dlErr } = await admin.storage
            .from("study-uploads")
            .download(fileRow.storage_path);
          if (dlErr || !blob) {
            return jsonError(request, requestId, 400, "BAD_REQUEST", "Uploaded object missing.");
          }

          const bytes = new Uint8Array(await blob.arrayBuffer());
          const scan = scanUploadedBytes(bytes, fileRow.mime_type);

          if (!scan.clean) {
            await admin.storage.from("study-uploads").remove([fileRow.storage_path]);
            await admin
              .from("uploaded_files")
              .update({ scan_status: "quarantined" })
              .eq("id", fileRow.id);

            await logSecurityEvent({
              userId: authRes.auth.userId,
              eventType: "upload_quarantined",
              ipHash: authRes.auth.ipHash,
              requestId,
              meta: { fileId: fileRow.id, reason: scan.reason },
            });

            return jsonError(
              request,
              requestId,
              422,
              "VALIDATION_ERROR",
              scan.reason || "Uploaded file failed security verification.",
            );
          }

          await admin.from("uploaded_files").update({ scan_status: "clean" }).eq("id", fileRow.id);

          return jsonSuccess(request, requestId, {
            fileId: fileRow.id,
            scanStatus: "clean",
          });
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Unable to scan uploaded file.",
          );
        }
      },
    },
  },
});
