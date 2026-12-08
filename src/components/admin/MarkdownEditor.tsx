"use client";

import { useEffect, useRef, useState } from "react";
import {
  Edit3,
  Eye,
  ImagePlus,
  Link2,
  Loader2,
  SplitSquareHorizontal,
} from "lucide-react";
import MarkdownContent from "@/src/components/portfolio/MarkdownContent";
import { normalizeImageUrl } from "@/src/lib/media/normalize";

type EditorMode = "write" | "split" | "preview";

type MediaStatus = {
  configured: boolean;
  owner: string;
  repo: string;
  branch: string;
};

export default function MarkdownEditor({
  label = "Content (Markdown)",
  value,
  onChange,
  folder,
  rows = 16,
}: {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  folder: "blogs" | "projects";
  rows?: number;
}) {
  const [mode, setMode] = useState<EditorMode>("split");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [mediaStatus, setMediaStatus] = useState<MediaStatus | null>(null);
  const [showUrlBar, setShowUrlBar] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [altInput, setAltInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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

  function insertAtCursor(snippet: string) {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${value.endsWith("\n") || !value ? "" : "\n\n"}${snippet}`);
      return;
    }

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);

    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function handleInsertUrl() {
    setUploadError(null);
    const normalized = normalizeImageUrl(urlInput);
    if (!normalized) {
      setUploadError("Please enter a valid http(s):// image URL or Google Drive share link.");
      return;
    }
    const cleanAlt = altInput.trim() || "image";
    insertAtCursor(`\n![${cleanAlt}](${normalized})\n`);
    setUrlInput("");
    setAltInput("");
    setShowUrlBar(false);
  }

  async function handleImageInsert(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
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
        throw new Error(data.error || "Image upload failed");
      }

      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      insertAtCursor(`\n![${alt}](${data.url})\n`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-mono uppercase tracking-wider text-[#979b8e]">
          {label}
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={handleImageInsert}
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono bg-[#2a2e27] border border-[#41463c] text-[#d5f258] hover:border-[#d5f258] disabled:opacity-50"
          >
            {uploading ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
            <span>{uploading ? "Uploading..." : "Upload Image"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setShowUrlBar((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono bg-[#252824] border border-[#393c35] text-[#c5cbb9] hover:border-[#d5f258] hover:text-[#d5f258]"
          >
            <Link2 size={13} />
            <span>Insert URL</span>
          </button>

          <div className="inline-flex rounded border border-[#393c35] bg-[#171916] p-0.5 text-xs font-mono">
            <button
              type="button"
              onClick={() => setMode("write")}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                mode === "write" ? "bg-[#2e332a] text-[#d5f258]" : "text-[#979b8e]"
              }`}
            >
              <Edit3 size={12} /> Write
            </button>
            <button
              type="button"
              onClick={() => setMode("split")}
              className={`hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded ${
                mode === "split" ? "bg-[#2e332a] text-[#d5f258]" : "text-[#979b8e]"
              }`}
            >
              <SplitSquareHorizontal size={12} /> Split
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                mode === "preview" ? "bg-[#2e332a] text-[#d5f258]" : "text-[#979b8e]"
              }`}
            >
              <Eye size={12} /> Preview
            </button>
          </div>
        </div>
      </div>

      {showUrlBar && (
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-md bg-[#171916] border border-[#393c35]">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Image URL or Google Drive share link..."
            className="flex-1 min-w-[200px] bg-[#20221f] border border-[#393c35] rounded px-2.5 py-1.5 text-xs text-[#eceee6] focus:border-[#d5f258] outline-none"
          />
          <input
            type="text"
            value={altInput}
            onChange={(e) => setAltInput(e.target.value)}
            placeholder="Alt caption (optional)"
            className="w-44 bg-[#20221f] border border-[#393c35] rounded px-2.5 py-1.5 text-xs text-[#eceee6] focus:border-[#d5f258] outline-none"
          />
          <button
            type="button"
            onClick={handleInsertUrl}
            className="px-3 py-1.5 rounded text-xs font-mono bg-[#d5f258] text-[#171817] font-medium"
          >
            Insert
          </button>
        </div>
      )}

      {mediaStatus && !mediaStatus.configured && (
        <p className="text-[11px] font-mono text-[#8c9184]">
          GitHub upload needs <code>GITHUB_MEDIA_TOKEN</code> in <code>.env.local</code> (targets{" "}
          <code>
            {mediaStatus.owner}/{mediaStatus.repo}@{mediaStatus.branch}
          </code>
          ). Or click <strong>Insert URL</strong> to embed any image/Google Drive link now.
        </p>
      )}

      {uploadError && <p className="text-xs text-[#e38c71] font-mono">{uploadError}</p>}

      <div
        className={`grid gap-4 ${
          mode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {mode !== "preview" && (
          <textarea
            ref={textareaRef}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Write GFM Markdown (headings, ```ts code blocks```, tables, ![img](url))..."
            className="w-full bg-[#171916] border border-[#393c35] rounded-md p-3.5 text-sm font-mono text-[#eceee6] placeholder-[#656b61] focus:border-[#d5f258] outline-none leading-relaxed resize-y"
          />
        )}

        {mode !== "write" && (
          <div className="bg-[#20221f] border border-[#393c35] rounded-md p-4 min-h-[320px] max-h-[600px] overflow-y-auto">
            {value.trim() ? (
              <MarkdownContent content={value} />
            ) : (
              <p className="text-xs font-mono text-[#6f7569]">
                Live Markdown preview will appear here...
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
