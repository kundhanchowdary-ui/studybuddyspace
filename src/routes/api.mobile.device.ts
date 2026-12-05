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
  requireAuth,
} from "@/server/security";

const deviceSchema = z.object({
  platform: z.enum(["ios", "android", "web"]),
  token: z.string().min(10).max(512),
  appVersion: z.string().min(1).max(32),
});

function compareSemver(a: string, b: string): number {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return -1;
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return 1;
  }
  return 0;
}

export const Route = createFileRoute("/api/mobile/device")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),

      // App version enforcement check for mobile & PWA clients
      GET: async ({ request }) => {
        const requestId = getRequestId(request);
        const ipHash = await hashIp(getClientIp(request));
        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "mobile_version_check",
          identifier: ipHash,
          limit: 60,
          windowSeconds: 60,
        });
        if (limited) return limited;

        const url = new URL(request.url);
        const platform = (url.searchParams.get("platform") || "web") as "ios" | "android" | "web";
        const currentVersion = sanitizeText(url.searchParams.get("version") || "1.0.0", 32);

        if (!["ios", "android", "web"].includes(platform)) {
          return jsonError(request, requestId, 400, "BAD_REQUEST", "Invalid platform.");
        }

        try {
          const admin = getSupabaseAdmin();
          const { data } = await admin
            .from("app_config")
            .select("platform, min_version, latest_version, force_update")
            .eq("platform", platform)
            .maybeSingle();

          const minVersion = data?.min_version || "1.0.0";
          const updateRequired =
            Boolean(data?.force_update) && compareSemver(currentVersion, minVersion) < 0;

          return jsonSuccess(request, requestId, {
            platform,
            currentVersion,
            minVersion,
            latestVersion: data?.latest_version || "1.0.0",
            updateRequired,
          });
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Unable to check app configuration.",
          );
        }
      },

      // Secure per-user push notification token registration
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrf = await enforceOriginCsrf(request, requestId);
        if (csrf) return csrf;

        const authRes = await requireAuth(request, requestId);
        if (!authRes.ok) return authRes.response;

        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "mobile_token_register",
          identifier: authRes.auth.userId,
          limit: 15,
          windowSeconds: 60,
        });
        if (limited) return limited;

        const body = await parseJsonBody(request, requestId, deviceSchema);
        if (!body.ok) return body.response;

        try {
          const admin = getSupabaseAdmin();
          const { error } = await admin.from("device_tokens").upsert(
            {
              user_id: authRes.auth.userId,
              platform: body.data.platform,
              token: sanitizeText(body.data.token, 512),
              app_version: sanitizeText(body.data.appVersion, 32),
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,token" },
          );
          if (error) throw error;

          return jsonSuccess(request, requestId, { registered: true }, 201);
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Unable to register device token.",
          );
        }
      },
    },
  },
});
