const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function firstHeaderHost(value: string | null): string {
  if (!value) return "";
  return value.split(",")[0]?.trim().toLowerCase() ?? "";
}

function parseUrlHost(raw: string | null): string {
  if (!raw) return "";
  try {
    return new URL(raw).host.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Enforces same-origin on state-changing requests (POST/PUT/PATCH/DELETE)
 * to block cross-site CSRF submissions even with SameSite=Lax cookies.
 */
export function verifySameOrigin(request: Request): boolean {
  if (SAFE_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const fetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (fetchSite === "cross-site") {
    return false;
  }

  const expectedHost =
    firstHeaderHost(request.headers.get("x-forwarded-host")) ||
    firstHeaderHost(request.headers.get("host")) ||
    parseUrlHost(request.url);

  if (!expectedHost) {
    return false;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    return parseUrlHost(origin) === expectedHost;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    return parseUrlHost(referer) === expectedHost;
  }

  return fetchSite === "same-origin";
}
