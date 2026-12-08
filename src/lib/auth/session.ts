import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@/src/lib/auth/constants";
import { verifyFirebaseIdToken } from "@/src/lib/auth/firebase-id-token";
import { signSessionToken, verifySessionToken } from "@/src/lib/auth/token";
import { getAdminSigningKeyMaterial, getFirebaseProjectId } from "@/src/lib/firebase/admin";

export { ADMIN_SESSION_COOKIE, SESSION_MAX_AGE_SECONDS };

export type AdminSession = {
  uid: string;
  email: string;
};

function getSessionSecret(): string {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) return explicit;

  const keyMaterial = getAdminSigningKeyMaterial();
  if (!keyMaterial) {
    throw new Error(
      "Missing signing secret: set ADMIN_SESSION_SECRET or Firebase Admin credentials."
    );
  }

  return createHash("sha256")
    .update(`portfolio-admin-session-v1:${keyMaterial}`)
    .digest("hex");
}

export function isAllowedAdminEmail(email?: string | null): boolean {
  const allowed = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!allowed || !email) {
    return false;
  }
  return email.trim().toLowerCase() === allowed;
}

export async function createAdminSessionCookie(idToken: string): Promise<{
  sessionCookie: string;
  session: AdminSession;
}> {
  const allowed = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!allowed) {
    throw new Error(
      "Server ADMIN_EMAIL is not loaded. Add ADMIN_EMAIL to .env.local and restart the dev server."
    );
  }

  const decoded = await verifyFirebaseIdToken(idToken, getFirebaseProjectId());

  if (!decoded.email || decoded.email.trim().toLowerCase() !== allowed) {
    throw new Error(
      `Account ${decoded.email ?? "(no email)"} is not authorized as ADMIN_EMAIL.`
    );
  }

  const sessionCookie = signSessionToken(
    {
      uid: decoded.uid,
      email: decoded.email,
      exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    },
    getSessionSecret()
  );

  return {
    sessionCookie,
    session: {
      uid: decoded.uid,
      email: decoded.email,
    },
  };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!value) {
    return null;
  }

  try {
    const verified = verifySessionToken(value, getSessionSecret());
    if (!verified || !isAllowedAdminEmail(verified.email)) {
      return null;
    }
    return verified;
  } catch {
    return null;
  }
}

export async function requireAdminPageSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

export async function setAdminSessionCookie(sessionCookie: string) {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
