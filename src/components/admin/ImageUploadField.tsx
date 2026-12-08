"use client";

import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Upload, X } from "lucide-react";
import { normalizeImageUrl } from "@/src/lib/media/normalize";

type MediaStatus = {
  configured: boolean;
  owner: string;
  repo: string;
  branch: string;
};

export default function ImageUploadField({
  label,
  value,
  onChange,
  folder,
  placeholder = "Paste image URL (or Google Drive share link) or upload",
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: "blogs" | "projects" | "about";
  placeholder?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mediaStatus, setMediaStatus] = useState<MediaStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/media")
      .then((res) => (res.ok ? (res.json() as Promise<MediaStatus>) : null))
      .then((data) => {
        if (!cancelled && data) setMediaStatus(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const previewUrl = normalizeImageUrl(value);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Upload failed");
      }

      onChange(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-mono uppercase tracking-wider text-[#979b8e]">
        {label}
      </label>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => {
            setError(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          className="flex-1 min-w-[200px] bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] placeholder-[#656b61] focus:border-[#d5f258] outline-none"
        />

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={handleFileSelect}
        />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          title={
            mediaStatus && !mediaStatus.configured
              ? `Requires GITHUB_MEDIA_TOKEN in .env.local (targets ${mediaStatus.owner}/${mediaStatus.repo}@${mediaStatus.branch})`
              : "Upload image to GitHub media branch"
          }
          className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-xs font-mono bg-[#2a2e27] border border-[#41463c] text-[#d5f258] hover:border-[#d5f258] disabled:opacity-50"
        >
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span>{uploading ? "Uploading..." : "Upload to GitHub"}</span>
        </button>

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md text-xs font-mono bg-[#252824] border border-[#393c35] text-[#979b8e] hover:text-[#e38c71]"
            title="Clear image URL"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {error && <p className="text-xs text-[#e38c71] font-mono">{error}</p>}

      {previewUrl ? (
        <div className="mt-2 rounded-md border border-[#393c35] bg-[#171916] p-2 inline-block max-w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-40 rounded object-contain"
          />
          {previewUrl !== value.trim() && (
            <p className="text-[11px] font-mono text-[#979b8e] mt-1 break-all">
              Normalized: {previewUrl}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-[#6f7569] font-mono">
          <ImageIcon size={13} />
          <span>
            {mediaStatus && !mediaStatus.configured
              ? `Paste any image/Google Drive URL above. To enable direct uploads (${mediaStatus.owner}/${mediaStatus.repo}@${mediaStatus.branch}), add GITHUB_MEDIA_TOKEN to .env.local.`
              : "Supports direct URLs, Google Drive share links, or GitHub media branch upload (max 3 MB)."}
          </span>
        </div>
      )}
    </div>
  );
}
