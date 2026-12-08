import { createVerify } from "node:crypto";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

export type VerifiedFirebaseUser = {
  uid: string;
  email: string | null;
};

let cachedCerts: { certs: Record<string, string>; expiresAtMs: number } | null = null;

function decodeBase64UrlJson<T>(segment: string): T {
  const raw = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(raw) as T;
}

export function verifyFirebaseIdTokenWithKeys(
  idToken: string,
  projectId: string,
  certs: Record<string, string>,
  nowSec = Math.floor(Date.now() / 1000)
): VerifiedFirebaseUser {
  if (!projectId) {
    throw new Error("Missing Firebase project ID for ID token verification.");
  }

  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed Firebase ID token.");
  }

  const [encodedHeader, encodedPayload, encodedSig] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(encodedHeader);

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Invalid Firebase ID token header.");
  }

  const pem = certs[header.kid];
  if (!pem) {
    throw new Error("Unknown signing key ID in Firebase ID token.");
  }

  const verifier = createVerify("RSA-SHA256");
  verifier.update(`${encodedHeader}.${encodedPayload}`);
  verifier.end();

  const signature = Buffer.from(encodedSig, "base64url");
  if (!verifier.verify(pem, signature)) {
    throw new Error("Invalid Firebase ID token signature.");
  }

  const payload = decodeBase64UrlJson<{
    aud?: unknown;
    iss?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    auth_time?: unknown;
    email?: unknown;
  }>(encodedPayload);

  if (payload.aud !== projectId) {
    throw new Error("Firebase ID token audience mismatch.");
  }

  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error("Firebase ID token issuer mismatch.");
  }

  if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new Error("Firebase ID token missing valid subject.");
  }

  if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
    throw new Error("Firebase ID token has expired.");
  }

  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    throw new Error("Firebase ID token issued-at timestamp is invalid.");
  }

  if (typeof payload.auth_time !== "number" || payload.auth_time > nowSec + 300) {
    throw new Error("Firebase ID token auth_time is invalid.");
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email : null,
  };
}

async function fetchGoogleCerts(forceRefresh = false): Promise<Record<string, string>> {
  const nowMs = Date.now();
  if (!forceRefresh && cachedCerts && cachedCerts.expiresAtMs > nowMs) {
    return cachedCerts.certs;
  }

  const response = await fetch(GOOGLE_CERTS_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch Google Firebase public keys (${response.status}).`);
  }

  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get("cache-control") ?? "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  cachedCerts = {
    certs,
    expiresAtMs: nowMs + Math.max(60, maxAgeSec) * 1000,
  };

  return certs;
}

export async function verifyFirebaseIdToken(
  idToken: string,
  projectId: string
): Promise<VerifiedFirebaseUser> {
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed Firebase ID token.");
  }

  const header = decodeBase64UrlJson<{ kid?: string }>(parts[0]);
  let certs = await fetchGoogleCerts(false);

  if (header.kid && !certs[header.kid]) {
    certs = await fetchGoogleCerts(true);
  }

  return verifyFirebaseIdTokenWithKeys(idToken, projectId, certs);
}
