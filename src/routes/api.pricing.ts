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

const quoteSchema = z.object({
  planCode: z.string().min(1).max(40),
  currency: z.enum(["INR", "USD"]).default("INR"),
  discountCode: z.string().max(32).optional(),
});

export const Route = createFileRoute("/api/pricing")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),

      // Authoritative pricing list fetched from database (never hardcoded on client)
      GET: async ({ request }) => {
        const requestId = getRequestId(request);
        const ipHash = await hashIp(getClientIp(request));
        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "pricing_get",
          identifier: ipHash,
          limit: 60,
          windowSeconds: 60,
        });
        if (limited) return limited;

        try {
          const admin = getSupabaseAdmin();
          const { data, error } = await admin
            .from("pricing_plans")
            .select(
              "code, name, price_inr_paise, price_usd_cents, billing_period, daily_ai_limit, max_cloud_storage_mb, features_json",
            )
            .eq("active", true)
            .order("price_inr_paise", { ascending: true });

          if (error) throw error;
          return jsonSuccess(request, requestId, { plans: data ?? [] });
        } catch {
          return jsonError(request, requestId, 500, "INTERNAL_ERROR", "Unable to load pricing.");
        }
      },

      // Server-side checkout quote calculation (client never sends price)
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const csrf = await enforceOriginCsrf(request, requestId);
        if (csrf) return csrf;

        const authRes = await requireAuth(request, requestId);
        if (!authRes.ok) return authRes.response;

        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "pricing_quote",
          identifier: authRes.auth.userId,
          limit: 20,
          windowSeconds: 60,
        });
        if (limited) return limited;

        const body = await parseJsonBody(request, requestId, quoteSchema);
        if (!body.ok) return body.response;

        try {
          const admin = getSupabaseAdmin();
          const planCode = sanitizeText(body.data.planCode, 40);
          const { data: plan, error: planErr } = await admin
            .from("pricing_plans")
            .select("code, name, price_inr_paise, price_usd_cents, billing_period")
            .eq("code", planCode)
            .eq("active", true)
            .maybeSingle();

          if (planErr) throw planErr;
          if (!plan) {
            return jsonError(request, requestId, 404, "NOT_FOUND", "Pricing plan not found.");
          }

          const baseMinor =
            body.data.currency === "INR" ? plan.price_inr_paise : plan.price_usd_cents;
          let percentOff = 0;
          let appliedCode: string | null = null;

          if (body.data.discountCode) {
            const cleanCode = sanitizeText(body.data.discountCode, 32).toUpperCase();
            const { data: coupon } = await admin
              .from("discount_codes")
              .select("code, percent_off, max_redemptions, redemptions, expires_at, active")
              .eq("code", cleanCode)
              .eq("active", true)
              .maybeSingle();

            const notExpired =
              !coupon?.expires_at || new Date(coupon.expires_at).getTime() > Date.now();
            const hasQuota =
              coupon?.max_redemptions == null || coupon.redemptions < coupon.max_redemptions;

            if (coupon && notExpired && hasQuota) {
              percentOff = coupon.percent_off;
              appliedCode = coupon.code;
            }
          }

          const discountMinor = Math.round((baseMinor * percentOff) / 100);
          const finalMinor = Math.max(0, baseMinor - discountMinor);

          return jsonSuccess(request, requestId, {
            planCode: plan.code,
            planName: plan.name,
            currency: body.data.currency,
            baseMinor,
            discountMinor,
            finalMinor,
            percentOff,
            appliedCode,
          });
        } catch {
          return jsonError(
            request,
            requestId,
            500,
            "INTERNAL_ERROR",
            "Unable to calculate checkout quote.",
          );
        }
      },
    },
  },
});
