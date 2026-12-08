/**
 * Normalizes pasted image URLs so Google Drive share links and standard URLs
 * render cleanly in <img> tags, while blocking unsafe protocols.
 */
export function normalizeImageUrl(rawUrl?: string | null): string {
  if (!rawUrl) return "";

  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("/")) {
    return trimmed.startsWith("//") ? "" : trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "";
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return "";
  }

  const host = parsed.hostname.toLowerCase();
  if (host === "drive.google.com" || host === "docs.google.com") {
    const fileId = extractGoogleDriveFileId(parsed);
    if (fileId) {
      return `https://lh3.googleusercontent.com/d/${fileId}=w1600`;
    }
  }

  return parsed.toString();
}

function extractGoogleDriveFileId(url: URL): string | null {
  const pathMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  const idParam = url.searchParams.get("id");
  if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
    return idParam;
  }

  return null;
}
