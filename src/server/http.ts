import { z } from "zod";

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

const REDACT_KEYS = new Set([
  "authorization",
  "cookie",
  "password",
  "token",
  "secret",
  "apikey",
  "service_role",
  "access_token",
  "refresh_token",
]);

function redactObject(input: unknown): unknown {
  if (!input || typeof input !== "object") return input;
  if (Array.isArray(input)) return input.map(redactObject);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    out[k] = REDACT_KEYS.has(k.toLowerCase()) ? "[REDACTED]" : redactObject(v);
  }
  return out;
}

export function getRequestId(request: Request): string {
  const existing = request.headers.get("x-request-id")?.trim();
  return existing && existing.length <= 64 ? existing : crypto.randomUUID();
}

export function getClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "unknown";
  return "unknown";
}

export async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(ip);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function logStructured(
  level: "info" | "warn" | "error",
  event: string,
  meta: Record<string, unknown> = {},
) {
  const payload = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...(redactObject(meta) as Record<string, unknown>),
  });
  if (level === "error") console.error(payload);
  else if (level === "warn") console.warn(payload);
  else console.log(payload);
}

export function getAllowedOrigins(request?: Request): string[] {
  const configured = process.env.VITE_APP_URL?.trim();
  const list = ["http://localhost:5173", "http://127.0.0.1:5173"];
  if (configured) list.push(configured.replace(/\/+$/, ""));
  if (request) {
    try {
      list.push(new URL(request.url).origin);
    } catch {
      // ignore invalid URL
    }
  }
  return Array.from(new Set(list));
}

export function buildSecurityHeaders(
  request: Request,
  requestId: string,
  extra: Record<string, string> = {},
): Headers {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "X-Request-Id": requestId,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Cache-Control": "no-store",
    Vary: "Origin",
    ...extra,
  });

  const origin = request.headers.get("origin");
  if (origin && getAllowedOrigins(request).includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    headers.set(
      "Access-Control-Allow-Headers",
      "Authorization, Content-Type, X-Request-Id, X-App-Platform, X-App-Version",
    );
  }
  return headers;
}

export function jsonSuccess(
  request: Request,
  requestId: string,
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers = buildSecurityHeaders(request, requestId, extraHeaders);
  if (status === 204) return new Response(null, { status: 204, headers });
  return new Response(JSON.stringify(data), { status, headers });
}

export function jsonError(
  request: Request,
  requestId: string,
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: unknown,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers = buildSecurityHeaders(request, requestId, extraHeaders);
  return new Response(
    JSON.stringify({
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    }),
    { status, headers },
  );
}

export function handleCorsPreflight(request: Request): Response {
  const requestId = getRequestId(request);
  return new Response(null, {
    status: 204,
    headers: buildSecurityHeaders(request, requestId),
  });
}

export function sanitizeText(value: string, maxLength = 500): string {
  const withoutTags = value.normalize("NFKC").replace(/<[^>]*>/g, "");
  const clean = Array.from(withoutTags)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
    })
    .join("");
  return clean.trim().slice(0, maxLength);
}

export async function parseJsonBody<T extends z.ZodTypeAny>(
  request: Request,
  requestId: string,
  schema: T,
  maxBytes = 32_768,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: Response }> {
  const lenHeader = Number(request.headers.get("content-length") || "0");
  if (lenHeader > maxBytes) {
    return {
      ok: false,
      response: jsonError(
        request,
        requestId,
        413,
        "PAYLOAD_TOO_LARGE",
        `Request body exceeds ${maxBytes} bytes limit.`,
      ),
    };
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: jsonError(request, requestId, 400, "BAD_REQUEST", "Unable to read request body."),
    };
  }

  if (new TextEncoder().encode(rawText).byteLength > maxBytes) {
    return {
      ok: false,
      response: jsonError(
        request,
        requestId,
        413,
        "PAYLOAD_TOO_LARGE",
        `Request body exceeds ${maxBytes} bytes limit.`,
      ),
    };
  }

  let parsed: unknown;
  try {
    parsed = rawText ? JSON.parse(rawText) : {};
  } catch {
    return {
      ok: false,
      response: jsonError(request, requestId, 400, "BAD_REQUEST", "Malformed JSON body."),
    };
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      response: jsonError(
        request,
        requestId,
        422,
        "VALIDATION_ERROR",
        "Request validation failed.",
        result.error.flatten().fieldErrors,
      ),
    };
  }

  return { ok: true, data: result.data };
}
