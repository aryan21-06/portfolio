"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { slugify } from "@/src/lib/schemas";
import type { Skill, Status } from "@/src/lib/types";

type SkillDraft = {
  id: string | null;
  name: string;
  slug: string;
  category: string;
  summary: string;
  toolsText: string;
  featured: boolean;
  status: Status;
  order: number;
};

function emptyDraft(nextOrder: number): SkillDraft {
  return {
    id: null,
    name: "",
    slug: "",
    category: "Engineering",
    summary: "",
    toolsText: "",
    featured: true,
    status: "published",
    order: nextOrder,
  };
}

function fromSkill(skill: Skill): SkillDraft {
  return {
    id: skill.id,
    name: skill.name,
    slug: skill.slug,
    category: skill.category,
    summary: skill.summary ?? "",
    toolsText: skill.tools.join(", "),
    featured: skill.featured,
    status: skill.status,
    order: skill.order ?? 0,
  };
}

export default function SkillsManager({ initialSkills }: { initialSkills: Skill[] }) {
  const router = useRouter();
  const [skills, setSkills] = useState<Skill[]>(initialSkills);
  const [editing, setEditing] = useState<SkillDraft | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reloadList() {
    const res = await fetch("/api/admin/skills");
    if (res.ok) {
      const data = (await res.json()) as { items: Skill[] };
      setSkills(data.items);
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
        name: editing.name,
        slug: editing.slug || slugify(editing.name),
        category: editing.category,
        summary: editing.summary,
        tools: editing.toolsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        featured: editing.featured,
        status: editing.status,
        order: Number(editing.order) || 0,
      };

      const url = editing.id
        ? `/api/admin/skills/${editing.id}`
        : "/api/admin/skills";
      const method = editing.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to save skill");

      await reloadList();
      setEditing(null);
      setMessage("Skill saved and public routes revalidated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save skill");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(skill: Skill) {
    if (!window.confirm(`Delete "${skill.name}"?`)) return;
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/skills/${skill.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error || "Failed to delete skill");
      return;
    }
    await reloadList();
    setMessage("Skill deleted.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium text-[#f3f5ed]">Skills</h1>
          <p className="text-xs text-[#979b8e] mt-1">
            Manage core disciplines and tool stacks shown on /skills and /resume.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMessage(null);
              setSlugLocked(false);
              setEditing(emptyDraft(skills.length + 1));
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-mono font-medium bg-[#d5f258] text-[#171817] hover:opacity-90"
          >
            <Plus size={15} /> Add Skill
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
              {editing.id ? `Editing: ${editing.name}` : "New Skill"}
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
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Name</label>
              <input
                required
                value={editing.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setEditing((prev) =>
                    prev ? { ...prev, name, slug: slugLocked ? prev.slug : slugify(name) } : prev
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

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Category</label>
              <input
                required
                value={editing.category}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, category: e.target.value } : prev))
                }
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">
              Tools (comma-separated)
            </label>
            <input
              value={editing.toolsText}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, toolsText: e.target.value } : prev))
              }
              placeholder="TypeScript, Next.js, PostgreSQL, Docker"
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">
              Summary (optional)
            </label>
            <textarea
              rows={2}
              value={editing.summary}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, summary: e.target.value } : prev))
              }
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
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

            <label className="inline-flex items-center gap-2 text-sm text-[#eceee6] cursor-pointer pt-5">
              <input
                type="checkbox"
                checked={editing.featured}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, featured: e.target.checked } : prev))
                }
                className="accent-[#d5f258]"
              />
              <span>Featured skill</span>
            </label>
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
              <span>{saving ? "Saving..." : "Save Skill"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-[#20221f] border border-[#393c35] rounded-xl divide-y divide-[#393c35]">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                      skill.status === "published"
                        ? "border-[#49693f] bg-[#202d1d] text-[#b9e6a8]"
                        : "border-[#5c4e2e] bg-[#2b2517] text-[#ebd18a]"
                    }`}
                  >
                    {skill.status}
                  </span>
                  <span className="text-xs font-mono text-[#7e8678]">{skill.category}</span>
                </div>
                <h3 className="text-sm font-medium text-[#f3f5ed]">{skill.name}</h3>
                <p className="text-xs text-[#979b8e] font-mono">{skill.tools.join(" / ")}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMessage(null);
                    setSlugLocked(true);
                    setEditing(fromSkill(skill));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#393c35] text-xs font-mono text-[#eceee6] hover:border-[#d5f258] hover:text-[#d5f258]"
                >
                  <Pencil size={13} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(skill)}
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
