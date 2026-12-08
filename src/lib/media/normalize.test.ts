import { describe, expect, it } from "bun:test";
import { normalizeImageUrl } from "./normalize";

describe("normalizeImageUrl", () => {
  it("converts Google Drive file/d share links to lh3 CDN format", () => {
    const url = "https://drive.google.com/file/d/1A2B3C_xyz-99/view?usp=sharing";
    expect(normalizeImageUrl(url)).toBe("https://lh3.googleusercontent.com/d/1A2B3C_xyz-99=w1600");
  });

  it("converts Google Drive open/uc id links to lh3 CDN format", () => {
    expect(normalizeImageUrl("https://drive.google.com/open?id=abc123_DEF")).toBe(
      "https://lh3.googleusercontent.com/d/abc123_DEF=w1600"
    );
    expect(normalizeImageUrl("https://drive.google.com/uc?export=view&id=abc123_DEF")).toBe(
      "https://lh3.googleusercontent.com/d/abc123_DEF=w1600"
    );
  });

  it("passes through local paths and valid https URLs", () => {
    expect(normalizeImageUrl("/projects/cosmikerp.png")).toBe("/projects/cosmikerp.png");
    expect(normalizeImageUrl("https://cdn.jsdelivr.net/gh/user/repo@media/img.png")).toBe(
      "https://cdn.jsdelivr.net/gh/user/repo@media/img.png"
    );
  });

  it("rejects empty or unsafe URLs", () => {
    expect(normalizeImageUrl("")).toBe("");
    expect(normalizeImageUrl("javascript:alert(1)")).toBe("");
    expect(normalizeImageUrl("data:image/png;base64,AAA")).toBe("");
    expect(normalizeImageUrl("//evil.example.com/a.png")).toBe("");
  });
});
