import { createHmac, timingSafeEqual } from "node:crypto";

export type SessionTokenPayload = {
  uid: string;
  email: string;
  exp: number;
};

function computeHmac(encodedPayload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(encodedPayload).digest();
}

export function signSessionToken(
  payload: SessionTokenPayload,
  secret: string
): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = computeHmac(encoded, secret).toString("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  nowMs = Date.now()
): { uid: string; email: string } | null {
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex === token.length - 1) {
    return null;
  }

  const encoded = token.slice(0, dotIndex);
  const sigPart = token.slice(dotIndex + 1);
  if (!encoded || !sigPart || sigPart.includes(".")) {
    return null;
  }

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigPart, "base64url");
  } catch {
    return null;
  }

  const expectedSig = computeHmac(encoded, secret);
  if (providedSig.length !== expectedSig.length) {
    return null;
  }
  if (!timingSafeEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<SessionTokenPayload>;

    if (
      typeof decoded.uid !== "string" ||
      !decoded.uid ||
      typeof decoded.email !== "string" ||
      !decoded.email ||
      typeof decoded.exp !== "number" ||
      decoded.exp <= nowMs
    ) {
      return null;
    }

    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}
