import { createFileRoute } from "@tanstack/react-router";
import { getRequestId, handleCorsPreflight, jsonError, jsonSuccess } from "@/server/http";
import { enforceOriginCsrf, getSupabaseAdmin, requireAuth } from "@/server/security";

export const Route = createFileRoute("/api/jobs/process")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),

      // Admin-only background job runner with exponential backoff & Dead Letter Queue
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrf = await enforceOriginCsrf(request, requestId);
        if (csrf) return csrf;

        const authRes = await requireAuth(request, requestId, ["admin"]);
        if (!authRes.ok) return authRes.response;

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
                const payload = job.payload_json as { fileId?: string };
                if (payload.fileId) {
                  await admin
                    .from("uploaded_files")
                    .update({ scan_status: "clean" })
                    .eq("id", payload.fileId);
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
