import { createClient } from "@supabase/supabase-js";
import { getAllowedOrigins, getClientIp, hashIp, jsonError, logStructured } from "./http.ts";

export type UserRole = "student" | "moderator" | "admin";

export interface AuthContext {
  userId: string;
  email?: string;
  role: UserRole;
  ipHash: string;
}

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Server misconfiguration: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  return createClient(url, serviceKey, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function logSecurityEvent(params: {
  userId?: string | null;
  eventType: string;
  ipHash: string;
  requestId: string;
  meta?: Record<string, unknown>;
}) {
  logStructured("warn", `security:${params.eventType}`, {
    userId: params.userId ?? null,
    ipHash: params.ipHash,
    requestId: params.requestId,
    meta: params.meta ?? {},
  });

  try {
    const admin = getSupabaseAdmin();
    await admin.from("security_events").insert({
      user_id: params.userId ?? null,
      event_type: params.eventType,
      ip_hash: params.ipHash,
      request_id: params.requestId,
      meta_json: params.meta ?? {},
    });
  } catch {
    // Audit write must not crash the request path
  }
}

export async function enforceOriginCsrf(
  request: Request,
  requestId: string,
): Promise<Response | null> {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;

  const origin = request.headers.get("origin");
  if (!origin) return null; // Non-browser / native mobile Bearer clients without Origin

  const allowed = getAllowedOrigins(request);
  if (!allowed.includes(origin)) {
    const ipHash = await hashIp(getClientIp(request));
    await logSecurityEvent({
      eventType: "csrf_origin_blocked",
      ipHash,
      requestId,
      meta: { origin },
    });
    return jsonError(request, requestId, 403, "FORBIDDEN", "Origin not allowed.");
  }
  return null;
}

export async function enforceRateLimit(params: {
  request: Request;
  requestId: string;
  scope: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<Response | null> {
  const bucketKey = `${params.scope}:${params.identifier}`;
  const ipHash = await hashIp(getClientIp(params.request));

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.rpc("consume_rate_limit", {
      p_bucket_key: bucketKey,
      p_limit: params.limit,
      p_window_seconds: params.windowSeconds,
    });
    if (!error && Array.isArray(data) && data[0]) {
      const row = data[0] as { allowed: boolean; retry_after_seconds: number };
      if (!row.allowed) {
        await logSecurityEvent({
          eventType: "rate_limit_hit",
          ipHash,
          requestId: params.requestId,
          meta: { scope: params.scope, retryAfter: row.retry_after_seconds },
        });
        return jsonError(
          params.request,
          params.requestId,
          429,
          "RATE_LIMITED",
          "Too many requests. Please slow down.",
          undefined,
          { "Retry-After": String(row.retry_after_seconds || params.windowSeconds) },
        );
      }
      return null;
    }
  } catch {
    // Fall back to process-local sliding window if DB RPC is unavailable
  }

  const now = Date.now();
  const existing = memoryBuckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    memoryBuckets.set(bucketKey, { count: 1, resetAt: now + params.windowSeconds * 1000 });
    return null;
  }
  existing.count += 1;
  if (existing.count > params.limit) {
    const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return jsonError(
      params.request,
      params.requestId,
      429,
      "RATE_LIMITED",
      "Too many requests. Please slow down.",
      undefined,
      { "Retry-After": String(retryAfter) },
    );
  }
  return null;
}

export async function requireAuth(
  request: Request,
  requestId: string,
  allowedRoles?: UserRole[],
): Promise<{ ok: true; auth: AuthContext } | { ok: false; response: Response }> {
  const ipHash = await hashIp(getClientIp(request));
  const authHeader = request.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    await logSecurityEvent({
      eventType: "auth_missing_token",
      ipHash,
      requestId,
    });
    return {
      ok: false,
      response: jsonError(
        request,
        requestId,
        401,
        "UNAUTHORIZED",
        "Missing or invalid Authorization header.",
      ),
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      ok: false,
      response: jsonError(request, requestId, 401, "UNAUTHORIZED", "Empty Bearer token."),
    };
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) {
    await logSecurityEvent({
      eventType: "auth_invalid_token",
      ipHash,
      requestId,
    });
    return {
      ok: false,
      response: jsonError(request, requestId, 401, "UNAUTHORIZED", "Invalid or expired token."),
    };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  const role = (profile?.role as UserRole) || "student";
  if (allowedRoles && !allowedRoles.includes(role)) {
    await logSecurityEvent({
      userId: data.user.id,
      eventType: "rbac_denied",
      ipHash,
      requestId,
      meta: { required: allowedRoles, actual: role },
    });
    return {
      ok: false,
      response: jsonError(request, requestId, 403, "FORBIDDEN", "Insufficient permissions."),
    };
  }

  return {
    ok: true,
    auth: {
      userId: data.user.id,
      email: data.user.email,
      role,
      ipHash,
    },
  };
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions)/i,
  /bypass\s+(safety|guardrails|policy)/i,
  /\bDAN\b.*\bdo\s+anything\s+now\b/i,
];

export function detectPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((re) => re.test(text));
}
