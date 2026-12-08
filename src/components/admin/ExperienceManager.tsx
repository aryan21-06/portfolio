"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { slugify } from "@/src/lib/schemas";
import type { Experience, Status } from "@/src/lib/types";

type ExperienceDraft = {
  id: string | null;
  role: string;
  company: string;
  slug: string;
  companyUrl: string;
  location: string;
  startDate: string;
  endDate: string;
  summary: string;
  highlightsText: string;
  tagsText: string;
  status: Status;
  order: number;
};

function emptyDraft(nextOrder: number): ExperienceDraft {
  return {
    id: null,
    role: "",
    company: "",
    slug: "",
    companyUrl: "",
    location: "",
    startDate: "2026-01",
    endDate: "",
    summary: "",
    highlightsText: "",
    tagsText: "",
    status: "published",
    order: nextOrder,
  };
}

function fromEntry(entry: Experience): ExperienceDraft {
  return {
    id: entry.id,
    role: entry.role,
    company: entry.company,
    slug: entry.slug,
    companyUrl: entry.companyUrl ?? "",
    location: entry.location ?? "",
    startDate: entry.startDate,
    endDate: entry.endDate ?? "",
    summary: entry.summary,
    highlightsText: entry.highlights.join("\n"),
    tagsText: entry.tags.join(", "),
    status: entry.status,
    order: entry.order ?? 0,
  };
}

export default function ExperienceManager({
  initialEntries,
}: {
  initialEntries: Experience[];
}) {
  const router = useRouter();
  const [entries, setEntries] = useState<Experience[]>(initialEntries);
  const [editing, setEditing] = useState<ExperienceDraft | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reloadList() {
    const res = await fetch("/api/admin/experience");
    if (res.ok) {
      const data = (await res.json()) as { items: Experience[] };
      setEntries(data.items);
    }
    router.refresh();
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const payload = {
        role: editing.role,
        company: editing.company,
        slug: editing.slug || slugify(editing.company || editing.role),
        companyUrl: editing.companyUrl,
        location: editing.location,
        startDate: editing.startDate,
        endDate: editing.endDate.trim() || null,
        summary: editing.summary,
        highlights: editing.highlightsText
          .split(/\n+/)
          .map((h) => h.trim())
          .filter(Boolean),
        tags: editing.tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        status: editing.status,
        order: Number(editing.order) || 0,
      };

      const url = editing.id
        ? `/api/admin/experience/${editing.id}`
        : "/api/admin/experience";
      const method = editing.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to save experience");

      await reloadList();
      setEditing(null);
      setMessage("Experience updated and public pages revalidated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save experience");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry: Experience) {
    if (!window.confirm(`Delete "${entry.role} at ${entry.company}"?`)) return;
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/experience/${entry.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error || "Failed to delete entry");
      return;
    }
    await reloadList();
    setMessage("Experience deleted.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium text-[#f3f5ed]">Experience</h1>
          <p className="text-xs text-[#979b8e] mt-1">
            Work history, leadership roles, and internships.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMessage(null);
              setSlugLocked(false);
              setEditing(emptyDraft(entries.length + 1));
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-mono font-medium bg-[#d5f258] text-[#171817] hover:opacity-90"
          >
            <Plus size={15} /> Add Experience
          </button>
        )}
      </div>

      {message && (
        <div className="p-3 rounded-md bg-[#202d1d] border border-[#49693f] text-xs font-mono text-[#b9e6a8]">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-md bg-[#2b1f1c] border border-[#6e3a2d] text-xs font-mono text-[#e38c71]">
          {error}
        </div>
      )}

      {editing ? (
        <form
          onSubmit={handleSave}
          className="bg-[#20221f] border border-[#393c35] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#393c35] pb-4">
            <h2 className="text-base font-medium text-[#f3f5ed]">
              {editing.id ? `Editing: ${editing.company}` : "New Experience Entry"}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-mono text-[#979b8e]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Role</label>
              <input
                required
                value={editing.role}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, role: e.target.value } : prev))
                }
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Company</label>
              <input
                required
                value={editing.company}
                onChange={(e) => {
                  const company = e.target.value;
                  setEditing((prev) =>
                    prev
                      ? { ...prev, company, slug: slugLocked ? prev.slug : slugify(company) }
                      : prev
                  );
                }}
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Slug</label>
              <input
                required
                value={editing.slug}
                onChange={(e) => {
                  setSlugLocked(true);
                  setEditing((prev) =>
                    prev ? { ...prev, slug: slugify(e.target.value) } : prev
                  );
                }}
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm font-mono text-[#d5f258] focus:border-[#d5f258] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">
                Start (YYYY-MM)
              </label>
              <input
                required
                value={editing.startDate}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, startDate: e.target.value } : prev))
                }
                placeholder="2025-06"
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm font-mono text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">
                End (blank = NOW)
              </label>
              <input
                value={editing.endDate}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, endDate: e.target.value } : prev))
                }
                placeholder="YYYY-MM or empty"
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm font-mono text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Status</label>
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev ? { ...prev, status: e.target.value as Status } : prev
                  )
                }
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Order</label>
              <input
                type="number"
                min={0}
                value={editing.order}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev ? { ...prev, order: Number(e.target.value) } : prev
                  )
                }
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Location</label>
              <input
                value={editing.location}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, location: e.target.value } : prev))
                }
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Company URL</label>
              <input
                value={editing.companyUrl}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, companyUrl: e.target.value } : prev))
                }
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Summary</label>
            <textarea
              required
              rows={2}
              value={editing.summary}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, summary: e.target.value } : prev))
              }
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">
              Highlights (one bullet per line)
            </label>
            <textarea
              rows={4}
              value={editing.highlightsText}
              onChange={(e) =>
                setEditing((prev) =>
                  prev ? { ...prev, highlightsText: e.target.value } : prev
                )
              }
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">
              Tags (comma-separated)
            </label>
            <input
              value={editing.tagsText}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, tagsText: e.target.value } : prev))
              }
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#393c35]">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-md text-xs font-mono border border-[#393c35] text-[#c5cbb9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md text-xs font-mono font-medium bg-[#d5f258] text-[#171817] hover:opacity-90 disabled:opacity-50"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              <span>{saving ? "Saving..." : "Save Experience"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-[#20221f] border border-[#393c35] rounded-xl divide-y divide-[#393c35]">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                      entry.status === "published"
                        ? "border-[#49693f] bg-[#202d1d] text-[#b9e6a8]"
                        : "border-[#5c4e2e] bg-[#2b2517] text-[#ebd18a]"
                    }`}
                  >
                    {entry.status}
                  </span>
                  <span className="text-xs font-mono text-[#7e8678]">
                    {entry.startDate} — {entry.endDate ?? "NOW"}
                  </span>
                </div>
                <h3 className="text-sm font-medium text-[#f3f5ed]">
                  {entry.role} <span className="text-[#979b8e]">/ {entry.company}</span>
                </h3>
                <p className="text-xs text-[#979b8e] line-clamp-1">{entry.summary}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMessage(null);
                    setSlugLocked(true);
                    setEditing(fromEntry(entry));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#393c35] text-xs font-mono text-[#eceee6] hover:border-[#d5f258] hover:text-[#d5f258]"
                >
                  <Pencil size={13} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(entry)}
                  className="p-2 rounded border border-[#393c35] text-[#979b8e] hover:text-[#e38c71] hover:border-[#e38c71]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
