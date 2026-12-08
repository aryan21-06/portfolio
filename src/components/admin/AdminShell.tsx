"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  ExternalLink,
  FileText,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  Wrench,
  X,
} from "lucide-react";
import { signOut } from "firebase/auth";
import { getClientAuth } from "@/src/lib/firebase/client";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/blogs", label: "Blogs", icon: FileText },
  { href: "/admin/projects", label: "Projects", icon: FolderGit2 },
  { href: "/admin/experience", label: "Experience", icon: Briefcase },
  { href: "/admin/skills", label: "Skills", icon: Wrench },
  { href: "/admin/about", label: "Site & About", icon: User },
];

export default function AdminShell({
  email,
  children,
}: {
  email: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/admin/session", { method: "DELETE" });
      try {
        await signOut(getClientAuth());
      } catch {
        // Client SDK may not be initialized on SSR-authenticated visits
      }
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#171916] text-[#eceee6] flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between px-4 h-14 bg-[#20221f] border-b border-[#393c35] sticky top-0 z-30">
        <Link href="/admin" className="font-mono text-sm text-[#d5f258] font-medium">
          aryan21 / admin
        </Link>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="p-2 rounded border border-[#393c35] text-[#c5cbb9]"
          aria-label="Toggle admin navigation"
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          menuOpen ? "flex" : "hidden"
        } md:flex flex-col w-full md:w-64 shrink-0 bg-[#20221f] border-b md:border-b-0 md:border-r border-[#393c35] p-4 justify-between md:sticky md:top-0 md:h-screen`}
      >
        <div className="space-y-6">
          <div className="hidden md:block px-2 pt-1">
            <Link href="/admin" className="font-mono text-sm text-[#d5f258] font-medium block">
              aryan21 / admin
            </Link>
            <p className="text-xs text-[#8c9184] mt-1 truncate" title={email}>
              {email}
            </p>
          </div>

          <nav className="space-y-1" aria-label="Admin sections">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                    active
                      ? "bg-[#2e332a] text-[#d5f258] border border-[#454d3e]"
                      : "text-[#c5cbb9] hover:bg-[#272a25] hover:text-[#eceee6] border border-transparent"
                  }`}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 mt-4 border-t border-[#393c35]">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-md text-xs font-mono text-[#c5cbb9] bg-[#252824] border border-[#393c35] hover:border-[#d5f258] hover:text-[#d5f258] transition-colors"
          >
            <span>View Portfolio</span>
            <ExternalLink size={14} />
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-mono text-[#e38c71] bg-[#252824] border border-[#393c35] hover:border-[#e38c71] transition-colors disabled:opacity-60"
          >
            <span>{signingOut ? "Signing out..." : "Sign out"}</span>
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
