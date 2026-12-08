import "server-only";
import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import fs from "node:fs";
import path from "node:path";

function readLocalCredentials(): Record<string, string> | null {
  const localCredentialsPath = path.join(process.cwd(), "firebase-adminsdk.json");
  if (!fs.existsSync(localCredentialsPath)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(localCredentialsPath, "utf8")) as Record<string, string>;
}

function getCredential() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (projectId && clientEmail && privateKey) {
    return cert({ projectId, clientEmail, privateKey });
  }

  const localCredentials = readLocalCredentials();
  if (localCredentials) {
    return cert(localCredentials);
  }

  return applicationDefault();
}

export function hasAdminCredentials(): boolean {
  if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    return true;
  }

  return fs.existsSync(path.join(process.cwd(), "firebase-adminsdk.json"));
}

export function getFirebaseProjectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    readLocalCredentials()?.project_id ||
    ""
  );
}

export function getAdminSigningKeyMaterial(): string {
  const envKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (envKey) return envKey;

  const localCredentials = readLocalCredentials();
  return localCredentials?.private_key ?? "";
}

export function getAdminApp(): App {
  return getApps()[0] ?? initializeApp({ credential: getCredential() });
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}
