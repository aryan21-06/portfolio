import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import AdminShell from "@/src/components/admin/AdminShell";
import { getAdminSession } from "@/src/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return <AdminShell email={session.email}>{children}</AdminShell>;
}
