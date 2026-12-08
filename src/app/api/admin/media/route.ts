import { NextResponse } from "next/server";
import { withAdminAuth } from "@/src/lib/auth/api";
import { getMediaStorage, getMediaStorageStatus } from "@/src/lib/media/storage";
import { detectImageType } from "@/src/lib/media/validate";

const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const MAX_BYTES = 3 * 1024 * 1024; // 3 MB

export async function GET(request: Request) {
  return withAdminAuth(request, async () => {
    return NextResponse.json(getMediaStorageStatus());
  });
}

export async function POST(request: Request) {
  return withAdminAuth(request, async () => {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 3 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const detectedType = detectImageType(buffer);

    if (!detectedType || !ALLOWED_TYPES.has(detectedType)) {
      return NextResponse.json(
        { error: "Unsupported or invalid image file. Allowed: PNG, JPEG, WebP, GIF, AVIF." },
        { status: 400 }
      );
    }

    const folder =
      folderRaw === "projects" || folderRaw === "about" ? folderRaw : "blogs";

    const uploaded = await getMediaStorage().uploadImage({
      buffer,
      filename: file.name || "image.png",
      contentType: detectedType,
      folder,
    });

    return NextResponse.json(uploaded, { status: 201 });
  });
}
