import ExperienceManager from "@/src/components/admin/ExperienceManager";
import { requireAdminPageSession } from "@/src/lib/auth/session";
import { getAllExperience } from "@/src/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminExperiencePage() {
  await requireAdminPageSession();
  const entries = await getAllExperience();
  return <ExperienceManager initialEntries={entries} />;
}
