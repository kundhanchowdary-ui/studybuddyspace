import { createClient } from "@supabase/supabase-js";
import {
  getAllowedOrigins,
  getClientIp,
  hashIp,
  jsonError,
  logStructured,
  readCookie,
  sha256Hex,
} from "./http.ts";

export type UserRole = "student" | "moderator" | "admin";

export interface AuthContext {
  userId: string;
  email?: string;
  role: UserRole;
  aal: "aal1" | "aal2";
  ipHash: string;
  accessToken: string;
}

export interface RequireAuthOptions {
  allowedRoles?: UserRole[];
  requireAal2ForAdmin?: boolean;
  requireAal2IfEnrolled?: boolean;
}

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = new TextEncoder().encode(a);
  const bufB = new TextEncoder().encode(b);
  const maxLen = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (bufA[i] ?? 0) ^ (bufB[i] ?? 0);
  }
  return diff === 0;
}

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

export function getSupabaseAnonServer() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anonKey) {
    throw new Error("Server misconfiguration: missing SUPABASE_URL or publishable key");
  }
  return createClient(url, anonKey, {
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

    if (
      params.eventType === "auth_login_failed" ||
      params.eventType === "password_reset_requested" ||
      params.eventType === "rbac_denied" ||
      params.eventType === "upload_quarantined"
    ) {
      await admin.rpc("evaluate_security_alerts", {
        p_event_type: params.eventType,
        p_ip_hash: params.ipHash,
        p_user_id: params.userId ?? null,
      });
    }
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

  const ipHash = await hashIp(getClientIp(request));
  const allowed = getAllowedOrigins(request);
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  if (origin) {
    if (!allowed.includes(origin)) {
      await logSecurityEvent({
        eventType: "csrf_origin_blocked",
        ipHash,
        requestId,
        meta: { origin },
      });
      return jsonError(request, requestId, 403, "FORBIDDEN", "Origin not allowed.");
    }
  } else if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowed.includes(refOrigin)) {
        await logSecurityEvent({
          eventType: "csrf_origin_blocked",
          ipHash,
          requestId,
          meta: { refOrigin },
        });
        return jsonError(request, requestId, 403, "FORBIDDEN", "Referer origin not allowed.");
      }
    } catch {
      return jsonError(request, requestId, 403, "FORBIDDEN", "Invalid referer header.");
    }
  }

  // Enforce double-submit CSRF token when a browser CSRF cookie is present
  const cookieToken = readCookie(request, "sb_csrf");
  const headerToken = request.headers.get("x-csrf-token");
  if (cookieToken) {
    if (!headerToken || !constantTimeEqual(cookieToken, headerToken)) {
      await logSecurityEvent({
        eventType: "csrf_token_mismatch",
        ipHash,
        requestId,
      });
      return jsonError(request, requestId, 403, "FORBIDDEN", "Invalid or missing CSRF token.");
    }
  } else if (origin && !request.headers.get("authorization")) {
    // Browser unauthenticated form/JSON mutation without CSRF cookie must mint /api/auth/csrf first
    if (!headerToken) {
      await logSecurityEvent({
        eventType: "csrf_token_missing",
        ipHash,
        requestId,
      });
      return jsonError(
        request,
        requestId,
        403,
        "FORBIDDEN",
        "CSRF token required for state-changing requests.",
      );
    }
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

function parseJwtAal(token: string): "aal1" | "aal2" {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return "aal1";
    const padded = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(padded)) as { aal?: string };
    return json.aal === "aal2" ? "aal2" : "aal1";
  } catch {
    return "aal1";
  }
}

export async function requireAuth(
  request: Request,
  requestId: string,
  rolesOrOptions?: UserRole[] | RequireAuthOptions,
): Promise<{ ok: true; auth: AuthContext } | { ok: false; response: Response }> {
  const options: RequireAuthOptions = Array.isArray(rolesOrOptions)
    ? { allowedRoles: rolesOrOptions }
    : (rolesOrOptions ?? {});
  const allowedRoles = options.allowedRoles;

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
  const aal = parseJwtAal(token);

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

  // Enforce MFA step-up for admin operations or when user has verified 2FA factors enrolled
  if ((options.requireAal2ForAdmin && role === "admin") || options.requireAal2IfEnrolled) {
    let hasVerifiedFactor = false;
    try {
      const { data: factorData } = await admin.auth.admin.mfa.listFactors({
        userId: data.user.id,
      });
      hasVerifiedFactor = Boolean(factorData?.factors?.some((f) => f.status === "verified"));
    } catch {
      hasVerifiedFactor = false;
    }

    const mustHaveAal2 =
      (options.requireAal2ForAdmin && role === "admin") ||
      (options.requireAal2IfEnrolled && hasVerifiedFactor);

    if (mustHaveAal2 && aal !== "aal2") {
      await logSecurityEvent({
        userId: data.user.id,
        eventType: "mfa_step_up_required",
        ipHash,
        requestId,
        meta: { role, aal, hasVerifiedFactor },
      });
      return {
        ok: false,
        response: jsonError(
          request,
          requestId,
          403,
          "FORBIDDEN",
          hasVerifiedFactor
            ? "Two-factor authentication (2FA) verification required for this operation."
            : "Administrator accounts must enroll and verify 2FA before accessing this endpoint.",
          { mfaRequired: true, enrollRequired: !hasVerifiedFactor },
        ),
      };
    }
  }

  return {
    ok: true,
    auth: {
      userId: data.user.id,
      email: data.user.email,
      role,
      aal,
      ipHash,
      accessToken: token,
    },
  };
}

/** Compute uppercase SHA-1 hex digest for HaveIBeenPwned k-anonymity lookup. */
export async function sha1UppercaseHex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

export function matchHibpRangeResponse(rangeBody: string, suffix: string): boolean {
  const upperSuffix = suffix.toUpperCase();
  const lines = rangeBody.split(/\r?\n/);
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx <= 0) continue;
    const candidate = line.slice(0, colonIdx).trim().toUpperCase();
    const count = Number(line.slice(colonIdx + 1).trim());
    if (candidate === upperSuffix && count > 0) return true;
  }
  return false;
}

/**
 * Checks HaveIBeenPwned Pwned Passwords k-anonymity API (5-char SHA-1 prefix only).
 * Returns `{ breached: true }` if the password has appeared in public data breaches.
 */
export async function checkPasswordBreachedHibp(
  password: string,
): Promise<{ breached: boolean; checked: boolean }> {
  try {
    const fullHash = await sha1UppercaseHex(password);
    const prefix = fullHash.slice(0, 5);
    const suffix = fullHash.slice(5);
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: {
        "Add-Padding": "true",
        "User-Agent": "StudyBuddySpace-SecurityCheck/1.0",
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { breached: false, checked: false };
    const body = await res.text();
    return { breached: matchHibpRangeResponse(body, suffix), checked: true };
  } catch {
    return { breached: false, checked: false };
  }
}

export async function recordUserSession(params: {
  userId: string;
  accessToken: string;
  ipHash: string;
  userAgent?: string | null;
}) {
  try {
    const admin = getSupabaseAdmin();
    const tokenHash = await sha256Hex(params.accessToken);
    await admin.rpc("register_user_session", {
      p_user_id: params.userId,
      p_token_hash: tokenHash,
      p_ip_hash: params.ipHash,
      p_user_agent: (params.userAgent || "unknown").slice(0, 160),
      p_max_concurrent: 5,
    });
  } catch {
    // Non-blocking audit/session tracking
  }
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions)/i,
  /bypass\s+(safety|guardrails|policy)/i,
  /\bDAN\b.*\bdo\s+anything\s+now\b/i,
  /<\|(im_start|im_end|system)\|>/i,
  /you\s+are\s+now\s+(in\s+)?(developer|jailbreak|unrestricted)\s+mode/i,
];

export function detectPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((re) => re.test(text));
}
