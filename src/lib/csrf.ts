// Client-side helper to obtain and attach double-submit CSRF tokens for first-party /api/* mutations.

let cachedCsrfToken: string | null = null;

export async function getCsrfToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  if (cachedCsrfToken) return cachedCsrfToken;
  try {
    const res = await fetch("/api/auth/csrf", {
      method: "GET",
      credentials: "same-origin",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { csrfToken?: string };
    if (data.csrfToken) {
      cachedCsrfToken = data.csrfToken;
      return cachedCsrfToken;
    }
    return null;
  } catch {
    return null;
  }
}

export function resetCsrfToken() {
  cachedCsrfToken = null;
}

export async function secureApiFetch(
  input: string,
  init: RequestInit & { accessToken?: string | null } = {},
): Promise<Response> {
  const { accessToken, headers: rawHeaders, method = "GET", ...rest } = init;
  const headers = new Headers(rawHeaders);
  if (!headers.has("Content-Type") && rest.body) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  const upperMethod = method.toUpperCase();
  if (upperMethod !== "GET" && upperMethod !== "HEAD" && upperMethod !== "OPTIONS") {
    const csrf = await getCsrfToken();
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }
  return fetch(input, {
    ...rest,
    method: upperMethod,
    credentials: "same-origin",
    headers,
  });
}
