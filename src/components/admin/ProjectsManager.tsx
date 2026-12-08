"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import ImageUploadField from "@/src/components/admin/ImageUploadField";
import MarkdownEditor from "@/src/components/admin/MarkdownEditor";
import { slugify } from "@/src/lib/schemas";
import type { Project, Status } from "@/src/lib/types";

type ProjectDraft = {
  id: string | null;
  title: string;
  slug: string;
  role: string;
  summary: string;
  content: string;
  tagsText: string;
  linksText: string;
  imageUrl: string;
  featured: boolean;
  status: Status;
  order: number;
};

function emptyDraft(nextOrder: number): ProjectDraft {
  return {
    id: null,
    title: "",
    slug: "",
    role: "Creator & Developer",
    summary: "",
    content: "",
    tagsText: "",
    linksText: "",
    imageUrl: "",
    featured: false,
    status: "published",
    order: nextOrder,
  };
}

function fromProject(p: Project): ProjectDraft {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    role: p.role ?? "",
    summary: p.summary,
    content: p.content ?? "",
    tagsText: p.tags.join(", "),
    linksText: p.links.join("\n"),
    imageUrl: p.imageUrl ?? "",
    featured: p.featured,
    status: p.status,
    order: p.order ?? 0,
  };
}

export default function ProjectsManager({
  initialProjects,
}: {
  initialProjects: Project[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [editing, setEditing] = useState<ProjectDraft | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reloadList() {
    const res = await fetch("/api/admin/projects");
    if (res.ok) {
      const data = (await res.json()) as { items: Project[] };
      setProjects(data.items);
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
        title: editing.title,
        slug: editing.slug || slugify(editing.title),
        role: editing.role,
        summary: editing.summary,
        content: editing.content,
        tags: editing.tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        links: editing.linksText
          .split(/\n+/)
          .map((l) => l.trim())
          .filter(Boolean),
        imageUrl: editing.imageUrl,
        featured: editing.featured,
        status: editing.status,
        order: Number(editing.order) || 0,
      };

      const url = editing.id
        ? `/api/admin/projects/${editing.id}`
        : "/api/admin/projects";
      const method = editing.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to save project");

      await reloadList();
      setEditing(null);
      setMessage("Project saved and public routes revalidated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save project");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project: Project) {
    if (!window.confirm(`Delete "${project.title}" permanently?`)) return;
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/projects/${project.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error || "Failed to delete project");
      return;
    }
    await reloadList();
    setMessage(`Deleted "${project.title}".`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium text-[#f3f5ed]">Projects</h1>
          <p className="text-xs text-[#979b8e] mt-1">
            Featured projects appear on the MOTD homepage dashboard.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMessage(null);
              setSlugLocked(false);
              setEditing(emptyDraft(projects.length + 1));
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-mono font-medium bg-[#d5f258] text-[#171817] hover:opacity-90"
          >
            <Plus size={15} /> New Project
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
          className="bg-[#20221f] border border-[#393c35] rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#393c35] pb-4">
            <h2 className="text-base font-medium text-[#f3f5ed]">
              {editing.id ? `Editing: ${editing.title}` : "New Project"}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-mono text-[#979b8e] hover:text-[#eceee6]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Title</label>
              <input
                required
                value={editing.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setEditing((prev) =>
                    prev
                      ? { ...prev, title, slug: slugLocked ? prev.slug : slugify(title) }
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">Role</label>
              <input
                value={editing.role}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, role: e.target.value } : prev))
                }
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">
                Links (one URL per line)
              </label>
              <textarea
                rows={2}
                value={editing.linksText}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, linksText: e.target.value } : prev))
                }
                placeholder="https://github.com/..."
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm font-mono text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#eceee6] cursor-pointer">
            <input
              type="checkbox"
              checked={editing.featured}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, featured: e.target.checked } : prev))
              }
              className="accent-[#d5f258]"
            />
            <span>Featured on homepage</span>
          </label>

          <ImageUploadField
            label="Project Image (optional — falls back to local asset if slug matches)"
            value={editing.imageUrl}
            onChange={(imageUrl) =>
              setEditing((prev) => (prev ? { ...prev, imageUrl } : prev))
            }
            folder="projects"
          />

          <MarkdownEditor
            label="Project Case Study (Markdown)"
            value={editing.content}
            onChange={(content) =>
              setEditing((prev) => (prev ? { ...prev, content } : prev))
            }
            folder="projects"
            rows={12}
          />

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
              <span>{saving ? "Saving..." : "Save Project"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-[#20221f] border border-[#393c35] rounded-xl divide-y divide-[#393c35]">
          {projects.map((project) => (
            <div
              key={project.id}
              className="p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                      project.status === "published"
                        ? "border-[#49693f] bg-[#202d1d] text-[#b9e6a8]"
                        : "border-[#5c4e2e] bg-[#2b2517] text-[#ebd18a]"
                    }`}
                  >
                    {project.status}
                  </span>
                  {project.featured && (
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-[#41463c] text-[#d5f258]">
                      featured
                    </span>
                  )}
                  <span className="text-xs font-mono text-[#7e8678]">
                    /{project.slug} · order {project.order}
                  </span>
                </div>
                <h3 className="text-sm font-medium text-[#f3f5ed]">{project.title}</h3>
                <p className="text-xs text-[#979b8e] line-clamp-1">{project.summary}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {project.status === "published" && (
                  <Link
                    href={`/projects/${project.slug}`}
                    target="_blank"
                    className="p-2 rounded border border-[#393c35] text-[#979b8e] hover:text-[#d5f258] hover:border-[#d5f258]"
                  >
                    <ExternalLink size={14} />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMessage(null);
                    setSlugLocked(true);
                    setEditing(fromProject(project));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#393c35] text-xs font-mono text-[#eceee6] hover:border-[#d5f258] hover:text-[#d5f258]"
                >
                  <Pencil size={13} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(project)}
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
