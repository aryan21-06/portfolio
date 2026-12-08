import { describe, expect, it } from "bun:test";
import { createSign, generateKeyPairSync } from "node:crypto";
import { verifyFirebaseIdTokenWithKeys } from "./firebase-id-token";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

const PROJECT_ID = "portfolio-test";
const KID = "test-kid-1";

function makeJwt(
  payloadOverrides: Record<string, unknown> = {},
  headerOverrides: Record<string, unknown> = {}
) {
  const now = 1_700_000_000;
  const header = { alg: "RS256", kid: KID, typ: "JWT", ...headerOverrides };
  const payload = {
    aud: PROJECT_ID,
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    sub: "uid-abc",
    email: "admin@example.com",
    iat: now - 10,
    auth_time: now - 10,
    exp: now + 3600,
    ...payloadOverrides,
  };

  const encodedHeader = Buffer.from(JSON.stringify(header)).toString("base64url");
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signer = createSign("RSA-SHA256");
  signer.update(`${encodedHeader}.${encodedPayload}`);
  signer.end();
  const sig = signer.sign(privateKey).toString("base64url");
  return `${encodedHeader}.${encodedPayload}.${sig}`;
}

describe("verifyFirebaseIdTokenWithKeys", () => {
  it("verifies a valid RS256 Firebase ID token", () => {
    const token = makeJwt();
    expect(
      verifyFirebaseIdTokenWithKeys(token, PROJECT_ID, { [KID]: publicKey }, 1_700_000_000)
    ).toEqual({
      uid: "uid-abc",
      email: "admin@example.com",
    });
  });

  it("rejects wrong aud, wrong iss, expired tokens, wrong alg, and tampered signatures", () => {
    const now = 1_700_000_000;
    const certs = { [KID]: publicKey };

    expect(() =>
      verifyFirebaseIdTokenWithKeys(makeJwt({ aud: "other" }), PROJECT_ID, certs, now)
    ).toThrow("audience");

    expect(() =>
      verifyFirebaseIdTokenWithKeys(
        makeJwt({ iss: "https://evil.example.com" }),
        PROJECT_ID,
        certs,
        now
      )
    ).toThrow("issuer");

    expect(() =>
      verifyFirebaseIdTokenWithKeys(makeJwt({ exp: now - 1 }), PROJECT_ID, certs, now)
    ).toThrow("expired");

    expect(() =>
      verifyFirebaseIdTokenWithKeys(makeJwt({}, { alg: "HS256" }), PROJECT_ID, certs, now)
    ).toThrow("header");

    const valid = makeJwt();
    const tampered = valid.slice(0, -4) + "AAAA";
    expect(() =>
      verifyFirebaseIdTokenWithKeys(tampered, PROJECT_ID, certs, now)
    ).toThrow("signature");
  });
});
