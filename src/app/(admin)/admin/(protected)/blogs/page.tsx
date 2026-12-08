import BlogsManager from "@/src/components/admin/BlogsManager";
import { requireAdminPageSession } from "@/src/lib/auth/session";
import { getAllBlogs } from "@/src/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminBlogsPage() {
  await requireAdminPageSession();
  const blogs = await getAllBlogs();
  return <BlogsManager initialBlogs={blogs} />;
}
