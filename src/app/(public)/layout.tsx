import type { ReactNode } from "react";
import TerminalShell from "@/src/components/terminal/TerminalShell";
import { getNavigationIndex } from "@/src/lib/data";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const navIndex = await getNavigationIndex();
  return <TerminalShell navIndex={navIndex}>{children}</TerminalShell>;
}
