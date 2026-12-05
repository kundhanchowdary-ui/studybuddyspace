import { createFileRoute } from "@tanstack/react-router";
import {
  getClientIp,
  getRequestId,
  handleCorsPreflight,
  hashIp,
  jsonError,
  jsonSuccess,
} from "@/server/http";
import { enforceRateLimit, getSupabaseAdmin } from "@/server/security";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      GET: async ({ request }) => {
        const requestId = getRequestId(request);
        const ipHash = await hashIp(getClientIp(request));
        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "health_check",
          identifier: ipHash,
          limit: 120,
          windowSeconds: 60,
        });
        if (limited) return limited;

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
