import { describe, expect, it } from "bun:test";
import { verifySameOrigin } from "./csrf";

describe("verifySameOrigin", () => {
  it("allows safe methods regardless of origin", () => {
    const req = new Request("http://localhost:3000/api/admin/blogs", { method: "GET" });
    expect(verifySameOrigin(req)).toBe(true);
  });

  it("allows matching Origin and Referer on mutations", () => {
    const sameOriginReq = new Request("http://localhost:3000/api/admin/blogs", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });
    const sameRefererReq = new Request("https://aryansevani.vercel.app/api/admin/blogs", {
      method: "DELETE",
      headers: {
        "x-forwarded-host": "aryansevani.vercel.app",
        referer: "https://aryansevani.vercel.app/admin/blogs",
      },
    });

    expect(verifySameOrigin(sameOriginReq)).toBe(true);
    expect(verifySameOrigin(sameRefererReq)).toBe(true);
  });

  it("blocks cross-origin, cross-site, and originless mutations", () => {
    const evilOrigin = new Request("http://localhost:3000/api/admin/blogs", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://evil.example.com" },
    });
    const crossSite = new Request("http://localhost:3000/api/admin/blogs", {
      method: "DELETE",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "sec-fetch-site": "cross-site",
      },
    });
    const missingOrigin = new Request("http://localhost:3000/api/admin/blogs", {
      method: "POST",
      headers: { host: "localhost:3000" },
    });

    expect(verifySameOrigin(evilOrigin)).toBe(false);
    expect(verifySameOrigin(crossSite)).toBe(false);
    expect(verifySameOrigin(missingOrigin)).toBe(false);
  });
});
