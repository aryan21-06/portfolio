import Link from "next/link";
import { ArrowRight, Briefcase, FileText, FolderGit2, Wrench } from "lucide-react";
import {
  getAbout,
  getAllBlogs,
  getAllExperience,
  getAllProjects,
  getAllSkills,
} from "@/src/lib/data";
import { requireAdminPageSession } from "@/src/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requireAdminPageSession();
  const [about, blogs, projects, experience, skills] = await Promise.all([
    getAbout(),
    getAllBlogs(),
    getAllProjects(),
    getAllExperience(),
    getAllSkills(),
  ]);

  const publishedBlogs = blogs.filter((b) => b.status === "published").length;
  const draftBlogs = blogs.length - publishedBlogs;
  const publishedProjects = projects.filter((p) => p.status === "published").length;

  const cards = [
    {
      label: "Blogs & Articles",
      value: blogs.length,
      detail: `${publishedBlogs} published · ${draftBlogs} drafts`,
      href: "/admin/blogs",
      icon: FileText,
    },
    {
      label: "Projects",
      value: projects.length,
      detail: `${publishedProjects} published`,
      href: "/admin/projects",
      icon: FolderGit2,
    },
    {
      label: "Experience",
      value: experience.length,
      detail: "Roles & leadership",
      href: "/admin/experience",
      icon: Briefcase,
    },
    {
      label: "Skills",
      value: skills.length,
      detail: "Disciplines & tools",
      href: "/admin/skills",
      icon: Wrench,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium text-[#f3f5ed]">
            Control Panel{about?.displayName ? ` · ${about.displayName}` : ""}
          </h1>
          <p className="text-xs text-[#979b8e] mt-1">
            All changes save directly to Firestore and revalidate public routes immediately.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/blogs"
            className="px-4 py-2 rounded-md text-xs font-mono font-medium bg-[#d5f258] text-[#171817] hover:opacity-90"
          >
            Write Blog Post
          </Link>
          <Link
            href="/admin/about"
            className="px-4 py-2 rounded-md text-xs font-mono border border-[#393c35] bg-[#20221f] text-[#eceee6] hover:border-[#d5f258]"
          >
            Edit Site Profile
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="bg-[#20221f] border border-[#393c35] rounded-xl p-5 space-y-3 hover:border-[#d5f258] transition-colors"
            >
              <div className="flex items-center justify-between text-[#979b8e]">
                <span className="text-xs font-mono uppercase">{card.label}</span>
                <Icon size={16} className="text-[#d5f258]" />
              </div>
              <div className="text-3xl font-mono text-[#f3f5ed]">{card.value}</div>
              <div className="flex items-center justify-between text-xs text-[#8c9184]">
                <span>{card.detail}</span>
                <ArrowRight size={14} className="text-[#d5f258]" />
              </div>
            </Link>
          );
        })}
      </div>

      <section className="bg-[#20221f] border border-[#393c35] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-mono uppercase text-[#979b8e]">Recent Articles</h2>
          <Link href="/admin/blogs" className="text-xs font-mono text-[#d5f258] hover:underline">
            Manage all -&gt;
          </Link>
        </div>

        {blogs.length === 0 ? (
          <p className="text-xs text-[#8c9184] font-mono">No articles yet.</p>
        ) : (
          <div className="divide-y divide-[#393c35]">
            {blogs.slice(0, 5).map((blog) => (
              <div key={blog.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm text-[#f3f5ed] truncate">{blog.title}</div>
                  <div className="text-xs font-mono text-[#7e8678]">
                    /{blog.slug} · {blog.status}
                  </div>
                </div>
                <Link
                  href="/admin/blogs"
                  className="text-xs font-mono text-[#d5f258] hover:underline shrink-0"
                >
                  Open
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
