"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import ImageUploadField from "@/src/components/admin/ImageUploadField";
import MarkdownEditor from "@/src/components/admin/MarkdownEditor";
import { estimateReadingTime, slugify } from "@/src/lib/schemas";
import type { Blog, Status } from "@/src/lib/types";

type BlogDraft = {
  id: string | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tagsText: string;
  isTech: boolean;
  readingTimeMinutes: string;
  coverImageUrl: string;
  status: Status;
  order: number;
  seoTitle: string;
  seoDescription: string;
};

function emptyBlogDraft(nextOrder: number): BlogDraft {
  return {
    id: null,
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    tagsText: "engineering",
    isTech: true,
    readingTimeMinutes: "",
    coverImageUrl: "",
    status: "draft",
    order: nextOrder,
    seoTitle: "",
    seoDescription: "",
  };
}

function fromBlog(blog: Blog): BlogDraft {
  return {
    id: blog.id,
    title: blog.title,
    slug: blog.slug,
    excerpt: blog.excerpt,
    content: blog.content,
    tagsText: blog.tags.join(", "),
    isTech: blog.isTech,
    readingTimeMinutes: String(blog.readingTimeMinutes || ""),
    coverImageUrl: blog.coverImageUrl ?? "",
    status: blog.status,
    order: blog.order ?? 0,
    seoTitle: blog.seo?.title ?? "",
    seoDescription: blog.seo?.description ?? "",
  };
}

export default function BlogsManager({ initialBlogs }: { initialBlogs: Blog[] }) {
  const router = useRouter();
  const [blogs, setBlogs] = useState<Blog[]>(initialBlogs);
  const [editing, setEditing] = useState<BlogDraft | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reloadList() {
    const res = await fetch("/api/admin/blogs");
    if (res.ok) {
      const data = (await res.json()) as { items: Blog[] };
      setBlogs(data.items);
    }
    router.refresh();
  }

  function startNew() {
    setError(null);
    setMessage(null);
    setSlugLocked(false);
    setEditing(emptyBlogDraft(blogs.length + 1));
  }

  function startEdit(blog: Blog) {
    setError(null);
    setMessage(null);
    setSlugLocked(true);
    setEditing(fromBlog(blog));
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const tags = editing.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: editing.title,
        slug: editing.slug || slugify(editing.title),
        excerpt: editing.excerpt,
        content: editing.content,
        tags,
        isTech: editing.isTech,
        readingTimeMinutes: editing.readingTimeMinutes
          ? Number(editing.readingTimeMinutes)
          : estimateReadingTime(editing.content),
        coverImageUrl: editing.coverImageUrl,
        status: editing.status,
        order: Number(editing.order) || 0,
        seo: {
          title: editing.seoTitle,
          description: editing.seoDescription,
        },
      };

      const url = editing.id ? `/api/admin/blogs/${editing.id}` : "/api/admin/blogs";
      const method = editing.id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to save blog");
      }

      await reloadList();
      setEditing(null);
      setMessage("Blog saved and public cache revalidated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save blog");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(blog: Blog) {
    if (!window.confirm(`Delete "${blog.title}" permanently?`)) return;
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/blogs/${blog.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error || "Failed to delete blog");
      return;
    }
    await reloadList();
    setMessage(`Deleted "${blog.title}".`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium text-[#f3f5ed]">Blogs &amp; Technical Articles</h1>
          <p className="text-xs text-[#979b8e] mt-1">
            Write GFM Markdown posts, upload cover or inline images, and publish immediately.
          </p>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-mono font-medium bg-[#d5f258] text-[#171817] hover:opacity-90"
          >
            <Plus size={15} /> New Blog Post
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
              {editing.id ? `Editing: ${editing.title}` : "New Blog Post"}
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
                      ? {
                          ...prev,
                          title,
                          slug: slugLocked ? prev.slug : slugify(title),
                        }
                      : prev
                  );
                }}
                placeholder="Designing a Write-Through Cache in Go"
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
                placeholder="write-through-cache-go"
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm font-mono text-[#d5f258] focus:border-[#d5f258] outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Excerpt</label>
            <textarea
              required
              rows={2}
              value={editing.excerpt}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, excerpt: e.target.value } : prev))
              }
              placeholder="Short 1-2 sentence summary displayed in blog lists and SEO metadata."
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published (live)</option>
              </select>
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
                placeholder="systems, nextjs, postgres"
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">
                Reading Time (min)
              </label>
              <input
                type="number"
                min={1}
                value={editing.readingTimeMinutes}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev ? { ...prev, readingTimeMinutes: e.target.value } : prev
                  )
                }
                placeholder={`Auto (${estimateReadingTime(editing.content)} min)`}
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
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

          <label className="inline-flex items-center gap-2 text-sm text-[#eceee6] cursor-pointer">
            <input
              type="checkbox"
              checked={editing.isTech}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, isTech: e.target.checked } : prev))
              }
              className="accent-[#d5f258]"
            />
            <span>Technical article (`isTech`)</span>
          </label>

          <ImageUploadField
            label="Cover Image"
            value={editing.coverImageUrl}
            onChange={(coverImageUrl) =>
              setEditing((prev) => (prev ? { ...prev, coverImageUrl } : prev))
            }
            folder="blogs"
          />

          <MarkdownEditor
            value={editing.content}
            onChange={(content) =>
              setEditing((prev) => (prev ? { ...prev, content } : prev))
            }
            folder="blogs"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#393c35]">
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">
                SEO Title (optional)
              </label>
              <input
                value={editing.seoTitle}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, seoTitle: e.target.value } : prev))
                }
                placeholder="Defaults to blog title"
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-mono uppercase text-[#979b8e]">
                SEO Description (optional)
              </label>
              <input
                value={editing.seoDescription}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev ? { ...prev, seoDescription: e.target.value } : prev
                  )
                }
                placeholder="Defaults to excerpt"
                className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#393c35]">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-md text-xs font-mono border border-[#393c35] text-[#c5cbb9] hover:border-[#979b8e]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md text-xs font-mono font-medium bg-[#d5f258] text-[#171817] hover:opacity-90 disabled:opacity-50"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              <span>{saving ? "Saving..." : "Save Blog Post"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-[#20221f] border border-[#393c35] rounded-xl divide-y divide-[#393c35]">
          {blogs.length === 0 ? (
            <p className="p-6 text-sm text-[#979b8e] font-mono">
              No blog posts yet. Click &quot;New Blog Post&quot; to write your first article.
            </p>
          ) : (
            blogs.map((blog) => (
              <div
                key={blog.id}
                className="p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                        blog.status === "published"
                          ? "border-[#49693f] bg-[#202d1d] text-[#b9e6a8]"
                          : "border-[#5c4e2e] bg-[#2b2517] text-[#ebd18a]"
                      }`}
                    >
                      {blog.status}
                    </span>
                    {blog.isTech && (
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-[#41463c] text-[#d5f258]">
                        tech
                      </span>
                    )}
                    <span className="text-xs font-mono text-[#7e8678]">
                      /{blog.slug} · {blog.readingTimeMinutes} min
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-[#f3f5ed] truncate">{blog.title}</h3>
                  <p className="text-xs text-[#979b8e] line-clamp-1">{blog.excerpt}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {blog.status === "published" && (
                    <Link
                      href={`/blogs/${blog.slug}`}
                      target="_blank"
                      className="p-2 rounded border border-[#393c35] text-[#979b8e] hover:text-[#d5f258] hover:border-[#d5f258]"
                      title="View live post"
                    >
                      <ExternalLink size={14} />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(blog)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#393c35] text-xs font-mono text-[#eceee6] hover:border-[#d5f258] hover:text-[#d5f258]"
                  >
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(blog)}
                    className="p-2 rounded border border-[#393c35] text-[#979b8e] hover:text-[#e38c71] hover:border-[#e38c71]"
                    title="Delete blog post"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
