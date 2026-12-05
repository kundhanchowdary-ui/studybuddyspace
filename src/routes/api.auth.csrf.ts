import { createFileRoute } from "@tanstack/react-router";
import {
  buildHardenedCookie,
  getClientIp,
  getRequestId,
  handleCorsPreflight,
  hashIp,
  jsonSuccess,
  readCookie,
} from "@/server/http";
import { enforceRateLimit } from "@/server/security";

function randomHex(byteCount = 32): string {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const Route = createFileRoute("/api/auth/csrf")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleCorsPreflight(request),
      GET: async ({ request }) => {
        const requestId = getRequestId(request);
        const ipHash = await hashIp(getClientIp(request));
        const limited = await enforceRateLimit({
          request,
          requestId,
          scope: "auth_csrf",
          identifier: ipHash,
          limit: 60,
          windowSeconds: 60,
        });
        if (limited) return limited;

        const existing = readCookie(request, "sb_csrf");
        const token = existing && /^[a-f0-9]{64}$/i.test(existing) ? existing : randomHex(32);
        const cookieHeader = buildHardenedCookie("sb_csrf", token, request, {
          maxAgeSeconds: 3600,
          sameSite: "Strict",
          httpOnly: true,
        });

        return jsonSuccess(request, requestId, { csrfToken: token }, 200, {
          "Set-Cookie": cookieHeader,
        });
      },
    },
  },
});
