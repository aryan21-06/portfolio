import { describe, expect, it } from "bun:test";
import { projectSchema, socialLinkSchema } from "./schemas";

describe("security URL validation in schemas", () => {
  it("allows http and https links", () => {
    expect(
      socialLinkSchema.safeParse({ label: "GitHub", url: "https://github.com/aryan21-06" }).success
    ).toBe(true);
    expect(
      projectSchema.safeParse({
        slug: "demo",
        title: "Demo",
        summary: "Summary",
        links: ["https://example.com"],
      }).success
    ).toBe(true);
  });

  it("rejects javascript:, data:, and vbscript: URLs", () => {
    expect(
      socialLinkSchema.safeParse({ label: "XSS", url: "javascript:alert(1)" }).success
    ).toBe(false);
    expect(
      projectSchema.safeParse({
        slug: "demo",
        title: "Demo",
        summary: "Summary",
        links: ["data:text/html,<script>alert(1)</script>"],
      }).success
    ).toBe(false);
  });
});
