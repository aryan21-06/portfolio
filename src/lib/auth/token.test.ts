import { describe, expect, it } from "bun:test";
import { signSessionToken, verifySessionToken } from "./token";

const SECRET = "test-session-secret-material";

describe("admin session token", () => {
  it("signs and verifies a valid token", () => {
    const now = 1_700_000_000_000;
    const token = signSessionToken(
      { uid: "user-123", email: "admin@example.com", exp: now + 60_000 },
      SECRET
    );

    expect(verifySessionToken(token, SECRET, now + 1000)).toEqual({
      uid: "user-123",
      email: "admin@example.com",
    });
  });

  it("rejects tampered payload or signature", () => {
    const now = 1_700_000_000_000;
    const token = signSessionToken(
      { uid: "user-123", email: "admin@example.com", exp: now + 60_000 },
      SECRET
    );
    const [encoded, sig] = token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({ uid: "user-123", email: "attacker@example.com", exp: now + 60_000 })
    ).toString("base64url");

    expect(verifySessionToken(`${tamperedPayload}.${sig}`, SECRET, now)).toBeNull();
    expect(verifySessionToken(`${encoded}.bad-signature`, SECRET, now)).toBeNull();
  });

  it("rejects wrong secret and expired tokens", () => {
    const now = 1_700_000_000_000;
    const token = signSessionToken(
      { uid: "user-123", email: "admin@example.com", exp: now + 10_000 },
      SECRET
    );

    expect(verifySessionToken(token, "wrong-secret", now)).toBeNull();
    expect(verifySessionToken(token, SECRET, now + 10_000)).toBeNull();
    expect(verifySessionToken(token, SECRET, now + 20_000)).toBeNull();
  });
});
