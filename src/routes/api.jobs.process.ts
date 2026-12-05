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

const jobsTriggerSchema = z.object({}).optional().default({});

export const Route = createFileRoute("/api/jobs/process")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),

      // Admin-only background job runner with MFA step-up, rate limiting, and deep upload malware scan
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrf = await enforceOriginCsrf(request, requestId);
        if (csrf) return csrf;

        const authRes = await requireAuth(request, requestId, {
          allowedRoles: ["admin"],
          requireAal2ForAdmin: true,
        });
        if (!authRes.ok) return authRes.response;

        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "jobs_process",
          identifier: authRes.auth.userId,
          limit: 10,
          windowSeconds: 60,
        });
        if (limited) return limited;

        const bodyCheck = await parseJsonBody(request, requestId, jobsTriggerSchema, 2048);
        if (!bodyCheck.ok) return bodyCheck.response;

        try {
          const admin = getSupabaseAdmin();
          const nowIso = new Date().toISOString();

          const { data: jobs, error } = await admin
            .from("background_jobs")
            .select("id, job_type, payload_json, attempts, max_attempts")
            .eq("status", "queued")
            .lte("next_run_at", nowIso)
            .order("next_run_at", { ascending: true })
            .limit(10);

          if (error) throw error;

          let completed = 0;
          let retried = 0;
          let deadLettered = 0;

          for (const job of jobs ?? []) {
            await admin
              .from("background_jobs")
              .update({ status: "processing", updated_at: new Date().toISOString() })
              .eq("id", job.id);

            try {
              if (job.job_type === "scan_uploaded_file") {
                const payload = job.payload_json as { fileId?: string; storagePath?: string };
                if (payload.fileId) {
                  const { data: meta } = await admin
                    .from("uploaded_files")
                    .select("mime_type, storage_path")
                    .eq("id", payload.fileId)
                    .maybeSingle();

                  if (meta?.storage_path) {
                    const { data: blob, error: dlErr } = await admin.storage
                      .from("study-uploads")
                      .download(meta.storage_path);
                    if (dlErr || !blob) throw new Error("Upload file missing for scan");
                    const bytes = new Uint8Array(await blob.arrayBuffer());
                    const scan = scanUploadedBytes(bytes, meta.mime_type);
                    if (!scan.clean) {
                      await admin.storage.from("study-uploads").remove([meta.storage_path]);
                      await admin
                        .from("uploaded_files")
                        .update({ scan_status: "quarantined" })
                        .eq("id", payload.fileId);
                      await logSecurityEvent({
                        userId: authRes.auth.userId,
                        eventType: "upload_quarantined",
                        ipHash: authRes.auth.ipHash,
                        requestId,
                        meta: { fileId: payload.fileId, reason: scan.reason },
                      });
                    } else {
                      await admin
                        .from("uploaded_files")
                        .update({ scan_status: "clean" })
                        .eq("id", payload.fileId);
                    }
                  }
                }
              }

              await admin
                .from("background_jobs")
                .update({ status: "completed", updated_at: new Date().toISOString() })
                .eq("id", job.id);
              completed += 1;
            } catch (err) {
              const nextAttempts = (job.attempts || 0) + 1;
              const isDlq = nextAttempts >= (job.max_attempts || 5);
              const backoffSec = Math.min(3600, Math.pow(2, nextAttempts) * 15);
              const nextRun = new Date(Date.now() + backoffSec * 1000).toISOString();

              await admin
                .from("background_jobs")
                .update({
                  status: isDlq ? "dead_letter" : "queued",
                  attempts: nextAttempts,
                  next_run_at: nextRun,
                  last_error: err instanceof Error ? err.message.slice(0, 300) : "Unknown error",
                  updated_at: new Date().toISOString(),
                })
                .eq("id", job.id);

              if (isDlq) deadLettered += 1;
              else retried += 1;
            }
          }

          return jsonSuccess(request, requestId, {
            processed: (jobs ?? []).length,
            completed,
            retried,
            deadLettered,
          });
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Failed to process background job batch.",
          );
        }
      },
    },
  },
});
