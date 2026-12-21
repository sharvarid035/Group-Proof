"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { PublicUser, User } from "@/types/domain";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";

interface LoginClientProps {
  currentUser: User | null;
  demoMode: boolean;
  demoUsers: PublicUser[];
}

export function LoginClient({
  currentUser,
  demoMode,
  demoUsers: initialDemoUsers,
}: LoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoUsers, setDemoUsers] = useState<PublicUser[]>(initialDemoUsers);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Unable to sign in.");
        return;
      }
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleInitDemo = async () => {
    setLoadingDemo(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        demoUsers?: PublicUser[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Unable to initialize demo mode.");
        return;
      }
      setDemoUsers(data.demoUsers ?? []);
    } catch {
      setError("Network error while loading fictional demo accounts.");
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleDemoSignIn = async (userId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Unable to start demo session.");
        return;
      }
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setError("Network error while starting demo session.");
    } finally {
      setLoading(false);
    }
  };

  const students = demoUsers.filter((u) => u.role === "student");
  const teachers = demoUsers.filter((u) => u.role === "teacher");

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Logo always links to public homepage "/" */}
            <BrandLogo />
            <span className="hidden sm:inline text-xs text-[#4b5f5a] dark:text-[#98aca7] border-l border-[#d5dcd8] dark:border-[#253330] pl-3">
              Contribution Evidence & Viva Review
            </span>
          </div>
          <div className="flex items-center gap-2">
            {currentUser && (
              <Link
                href={currentUser.role === "teacher" ? "/teacher" : "/student"}
                className="text-xs px-3 py-1.5 rounded-md bg-[#0f766e] text-white font-medium hover:bg-[#0b5d56] transition-colors"
              >
                Open Dashboard →
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
              Secure Workspace Access
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
              Sign in to GroupProof
            </h1>
            <p className="text-sm text-[#4b5f5a] dark:text-[#98aca7] leading-relaxed">
              Access your group project evidence ledger, peer verification feed,
              Red Zone monitoring signals, and role-separated viva tools.
            </p>
          </div>

          <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] divide-y divide-[#d5dcd8] dark:divide-[#253330]">
            <div className="p-3.5 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#0f766e] dark:text-teal-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Protected Role Boundaries</p>
                <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                  Scrypt password hashing, server-validated session tokens, and
                  authorized faculty provisioning.
                </p>
              </div>
            </div>
            <div className="p-3.5 flex items-start gap-3">
              <Users className="w-4 h-4 text-[#0f766e] dark:text-teal-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Invisible Work & Shared Credit</p>
                <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                  Track research, debugging, mentoring, and failed experiments
                  alongside code and documentation.
                </p>
              </div>
            </div>
            <div className="p-3.5 flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-[#0f766e] dark:text-teal-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Faculty-Controlled Review</p>
                <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                  Warnings and viva prompts support discussion only—never
                  automatic grading or misconduct claims.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold">Account Sign In</h2>
              <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                Enter your registered email and password.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium mb-1"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@college.edu"
                  className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium mb-1"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-2.5 text-xs rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#0f766e] text-white hover:bg-[#0b5d56] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>{loading ? "Signing in..." : "Sign in"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-3 border-t border-[#d5dcd8] dark:border-[#253330] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4b5f5a] dark:text-[#98aca7]">
              <span>New student or invited faculty?</span>
              <Link
                href="/register"
                className="font-semibold text-[#0f766e] dark:text-teal-400 hover:underline"
              >
                Create an account →
              </Link>
            </div>
          </div>

          {demoMode && (
            <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
                    Demo Environment (Fictional Data Only)
                  </h3>
                  <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                    Explicitly enabled for local hackathon walkthroughs. Disabled
                    automatically in production unless{" "}
                    <code className="font-mono">GROUPPROOF_DEMO_MODE=true</code>.
                  </p>
                </div>
                {demoUsers.length === 0 && (
                  <button
                    type="button"
                    disabled={loadingDemo}
                    onClick={() => void handleInitDemo()}
                    className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[#0f766e] text-[#0f766e] dark:text-teal-300 hover:bg-[#0f766e] hover:text-white transition-colors cursor-pointer"
                  >
                    {loadingDemo ? "Loading..." : "Load Fictional Demo Project"}
                  </button>
                )}
              </div>

              {demoUsers.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {students.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      disabled={loading}
                      onClick={() => void handleDemoSignIn(u.id)}
                      className="flex items-center justify-between px-3 py-2 text-left text-xs rounded-md border border-[#d5dcd8] dark:border-[#253330] hover:border-[#0f766e] hover:bg-[#0f766e]/5 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <GraduationCap className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                        {u.name}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-sm border border-[#d5dcd8] dark:border-[#253330]">
                        Student Demo
                      </span>
                    </button>
                  ))}
                  {teachers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      disabled={loading}
                      onClick={() => void handleDemoSignIn(u.id)}
                      className="sm:col-span-2 flex items-center justify-between px-3 py-2 text-left text-xs rounded-md border border-[#0f766e]/40 bg-[#0f766e]/5 hover:bg-[#0f766e]/10 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <BookOpenCheck className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                        {u.name}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-sm bg-[#0f766e] text-white">
                        Faculty Demo
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
