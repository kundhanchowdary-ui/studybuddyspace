import { createMiddleware, createStart } from "@tanstack/react-start";
import {
  applyDocumentSecurityHeaders,
  getRequestId,
  isHttpsRequest,
  isLocalhostUrl,
  jsonError,
} from "@/server/http";

const MAX_API_BODY_BYTES = 262_144; // 256 KB hard cap across all API endpoints

const securityHeadersMiddleware = createMiddleware({ type: "request" }).server(
  async ({ next, request }) => {
    const requestId = getRequestId(request);

    // Enforce HTTPS in production deployments behind TLS-terminating proxies
    const xfProto = request.headers.get("x-forwarded-proto")?.toLowerCase();
    if (xfProto === "http" && !isHttpsRequest(request) && !isLocalhostUrl(request.url)) {
      const httpsUrl = new URL(request.url);
      httpsUrl.protocol = "https:";
      return Response.redirect(httpsUrl.toString(), 301);
    }

    // Early Content-Length DoS guard on API routes before body buffering
    const pathname = new URL(request.url).pathname;
    if (pathname.startsWith("/api/")) {
      const contentLength = Number(request.headers.get("content-length") || "0");
      if (contentLength > MAX_API_BODY_BYTES) {
        return jsonError(
          request,
          requestId,
          413,
          "PAYLOAD_TOO_LARGE",
          `Payload exceeds ${MAX_API_BODY_BYTES} bytes cap.`,
        );
      }
    }

    const result = await next();
    const res = result.response;
    const headers = new Headers(res.headers);
    applyDocumentSecurityHeaders(headers, request, requestId);

    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  },
);

export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeadersMiddleware],
}));
