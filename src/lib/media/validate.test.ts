import { describe, expect, it } from "bun:test";
import { detectImageType } from "./validate";

describe("detectImageType", () => {
  it("recognizes valid PNG, JPEG, GIF, WebP, and AVIF signatures", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const gif = Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00", "binary");
    const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.from([1, 0, 0, 0]), Buffer.from("WEBP")]);
    const avif = Buffer.concat([Buffer.from([0, 0, 0, 20]), Buffer.from("ftypavif\x00\x00\x00\x00")]);

    expect(detectImageType(png)).toBe("image/png");
    expect(detectImageType(jpg)).toBe("image/jpeg");
    expect(detectImageType(gif)).toBe("image/gif");
    expect(detectImageType(webp)).toBe("image/webp");
    expect(detectImageType(avif)).toBe("image/avif");
  });

  it("rejects disguised HTML, SVG, and truncated buffers", () => {
    expect(detectImageType(Buffer.from("<html><script>alert(1)</script></html>"))).toBeNull();
    expect(detectImageType(Buffer.from("<svg onload=alert(1)></svg>"))).toBeNull();
    expect(detectImageType(Buffer.from([0x89, 0x50]))).toBeNull();
  });
});
