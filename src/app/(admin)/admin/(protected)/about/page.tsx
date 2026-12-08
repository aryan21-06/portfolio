import AboutEditor from "@/src/components/admin/AboutEditor";
import { requireAdminPageSession } from "@/src/lib/auth/session";
import { getAbout } from "@/src/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminAboutPage() {
  await requireAdminPageSession();
  const about = await getAbout();
  return <AboutEditor initialAbout={about} />;
}
