import SkillsManager from "@/src/components/admin/SkillsManager";
import { requireAdminPageSession } from "@/src/lib/auth/session";
import { getAllSkills } from "@/src/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminSkillsPage() {
  await requireAdminPageSession();
  const skills = await getAllSkills();
  return <SkillsManager initialSkills={skills} />;
}
