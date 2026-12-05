import { createFileRoute } from "@tanstack/react-router";
import { getRequestId, handleCorsPreflight, jsonError, jsonSuccess } from "@/server/http";
import { getSupabaseAdmin } from "@/server/security";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      GET: async ({ request }) => {
        const requestId = getRequestId(request);
        try {
          const admin = getSupabaseAdmin();
          const { error } = await admin.from("app_config").select("platform").limit(1);
          if (error) throw error;
          return jsonSuccess(request, requestId, {
            status: "ok",
            database: "connected",
            timestamp: new Date().toISOString(),
          });
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Service health check failed.",
          );
        }
      },
    },
  },
});
