"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Loader2, Lock } from "lucide-react";
import { getClientAuth } from "@/src/lib/firebase/client";

function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const auth = getClientAuth();
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await cred.user.getIdToken();

      const res = await fetch("/api/admin/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Sign in failed");
      }

      const isSafeAdminTarget =
        nextPath.startsWith("/admin") &&
        !nextPath.startsWith("/admin/login") &&
        !nextPath.startsWith("//") &&
        !nextPath.includes("\\");
      const safeTarget = isSafeAdminTarget ? nextPath : "/admin";
      window.location.assign(safeTarget);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="admin-email" className="block text-xs font-mono text-[#979b8e] uppercase">
          Admin Email
        </label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2.5 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="admin-password" className="block text-xs font-mono text-[#979b8e] uppercase">
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2.5 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
        />
      </div>

      {error && (
        <div className="p-3 rounded-md bg-[#2b1f1c] border border-[#6e3a2d] text-xs font-mono text-[#e38c71]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 bg-[#d5f258] text-[#171817] font-mono text-sm font-medium py-2.5 px-4 rounded-md hover:opacity-90 disabled:opacity-50"
      >
        {loading && <Loader2 size={15} className="animate-spin" />}
        <span>{loading ? "Signing in..." : "Sign in to Control Panel"}</span>
      </button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen bg-[#171916] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#20221f] border border-[#393c35] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#d5f258]">
            <Lock size={14} />
            <span>ADMIN ACCESS</span>
          </div>
          <h1 className="text-xl font-medium text-[#f3f5ed]">Portfolio Control Panel</h1>
          <p className="text-xs text-[#979b8e]">
            Sign in with your Firebase Auth admin account to manage blogs, projects, skills, and site info.
          </p>
        </div>

        <Suspense fallback={<div className="text-xs font-mono text-[#979b8e]">Loading form...</div>}>
          <LoginForm />
        </Suspense>

        <div className="pt-4 border-t border-[#393c35] text-xs font-mono text-[#8c9184]">
          <Link href="/" className="hover:text-[#d5f258]">
            &lt;- back to portfolio
          </Link>
        </div>
      </div>
    </main>
  );
}
