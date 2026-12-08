import ProjectsManager from "@/src/components/admin/ProjectsManager";
import { requireAdminPageSession } from "@/src/lib/auth/session";
import { getAllProjects } from "@/src/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  await requireAdminPageSession();
  const projects = await getAllProjects();
  return <ProjectsManager initialProjects={projects} />;
}
