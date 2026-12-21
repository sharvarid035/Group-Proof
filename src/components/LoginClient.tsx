"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Sparkles,
} from "lucide-react";
import type { PublicUser, User, UserRole } from "@/types/domain";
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
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    currentUser?.role ?? "student"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | string | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [demoUsers] = useState<PublicUser[]>(initialDemoUsers);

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

  const handleDemoQuickAccess = async (payload: {
    role?: UserRole;
    userId?: string;
  }) => {
    setDemoLoadingRole(payload.userId ?? payload.role ?? "demo");
    setError(null);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
      setDemoLoadingRole(null);
    }
  };

  const students = demoUsers.filter((u) => u.role === "student");

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f6f7f5] dark:bg-[#0b100f]">
      {/* Left Half (50%): Full-height team collaboration image */}
      <div className="relative w-full h-44 sm:h-56 lg:w-1/2 lg:min-h-screen shrink-0 overflow-hidden bg-[#102420]">
        <Image
          src="/signup.jpg"
          alt="Students collaborating around a table with laptops and research notes"
          fill
          priority
          unoptimized
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/15 pointer-events-none" />
      </div>

      {/* Right Half (50%): Clean centered Sign In panel */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between px-5 sm:px-10 py-6">
        <div className="flex items-center justify-between gap-3">
          <BrandLogo />
          <div className="flex items-center gap-2">
            {currentUser && (
              <Link
                href={currentUser.role === "teacher" ? "/teacher" : "/student"}
                className="text-xs px-3 py-1.5 rounded-md bg-[#0f766e] text-white font-medium hover:bg-[#0b5d56] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                Dashboard →
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>

        <div className="max-w-md w-full mx-auto my-auto py-8 space-y-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
              Every role counts. Every effort shows.
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#102420] dark:text-[#eef3f1]">
              Sign in to GroupProof
            </h1>
            <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7]">
              Enter your email and password to access your workspace.
            </p>
          </div>

          <div className="rounded-lg border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-6 space-y-5 shadow-xs hover:border-blue-600/30 dark:hover:border-blue-400/30 transition-all duration-200">
            {/* Role Toggle */}
            <div
              className="grid grid-cols-2 gap-2"
              role="group"
              aria-label="Account role"
            >
              <button
                type="button"
                onClick={() => setSelectedRole("student")}
                className={`p-2.5 rounded-md border text-left text-xs transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  selectedRole === "student"
                    ? "border-[#0f766e] bg-[#0f766e]/10 text-[#102420] dark:text-[#eef3f1] shadow-xs"
                    : "border-[#d5dcd8] dark:border-[#253330] text-[#4b5f5a] dark:text-[#98aca7] hover:border-blue-600/40 dark:hover:border-blue-400/40 hover:bg-[#eff2f0]/60 dark:hover:bg-[#192422]/60"
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <GraduationCap className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                  <span>Student</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole("teacher")}
                className={`p-2.5 rounded-md border text-left text-xs transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  selectedRole === "teacher"
                    ? "border-[#0f766e] bg-[#0f766e]/10 text-[#102420] dark:text-[#eef3f1] shadow-xs"
                    : "border-[#d5dcd8] dark:border-[#253330] text-[#4b5f5a] dark:text-[#98aca7] hover:border-blue-600/40 dark:hover:border-blue-400/40 hover:bg-[#eff2f0]/60 dark:hover:bg-[#192422]/60"
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <BookOpenCheck className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                  <span>Teacher</span>
                </div>
              </button>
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
                  placeholder={
                    selectedRole === "teacher"
                      ? "faculty@college.edu"
                      : "student@college.edu"
                  }
                  className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] hover:border-[#0f766e]/50 focus:outline-none focus:ring-2 focus:ring-[#0f766e] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-3 pr-10 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] hover:border-[#0f766e]/50 focus:outline-none focus:ring-2 focus:ring-[#0f766e] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 px-2.5 inline-flex items-center text-[#4b5f5a] dark:text-[#98aca7] hover:text-[#102420] dark:hover:text-[#eef3f1] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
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
                disabled={loading || demoLoadingRole !== null}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#0f766e] text-white hover:bg-[#0b5d56] hover:shadow-md active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              >
                <KeyRound className="w-4 h-4" />
                <span>{loading ? "Signing in..." : "Sign In"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-3 border-t border-[#d5dcd8] dark:border-[#253330] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4b5f5a] dark:text-[#98aca7]">
              <span>Don&apos;t have an account yet?</span>
              <Link
                href="/register"
                className="font-semibold text-[#0f766e] dark:text-teal-400 hover:underline transition-opacity hover:opacity-85 cursor-pointer"
              >
                Sign up →
              </Link>
            </div>
          </div>

          {/* Discreet Quick Demo Access for Hackathon Judges */}
          {demoMode && (
            <div className="rounded-lg border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-4 space-y-3 hover:border-blue-600/40 dark:hover:border-blue-400/40 transition-all duration-200">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#102420] dark:text-[#eef3f1]">
                  <Sparkles className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                  <span>Quick Demo Access for Reviewers</span>
                </div>
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-sm bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-300">
                  Pre-seeded
                </span>
              </div>
              <p className="text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                Explore Smart Campus Energy Monitor with multi-domain logs, Red
                Zone alerts, and role-separated viva tools in one click.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading || demoLoadingRole !== null}
                  onClick={() => void handleDemoQuickAccess({ role: "student" })}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] text-[#102420] dark:text-[#eef3f1] hover:border-blue-600/50 dark:hover:border-blue-400/50 hover:bg-[#eff2f0] dark:hover:bg-[#192422] hover:shadow-sm active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                  <span>
                    {demoLoadingRole === "student"
                      ? "Loading..."
                      : "Try as Student"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={loading || demoLoadingRole !== null}
                  onClick={() => void handleDemoQuickAccess({ role: "teacher" })}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#0f766e]/40 bg-[#0f766e]/8 text-[#0f766e] dark:text-teal-300 hover:bg-[#0f766e] hover:text-white hover:border-[#0f766e] hover:shadow-sm active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                >
                  <BookOpenCheck className="w-3.5 h-3.5" />
                  <span>
                    {demoLoadingRole === "teacher"
                      ? "Loading..."
                      : "Try as Teacher"}
                  </span>
                </button>
              </div>

              {students.length > 1 && (
                <div className="pt-2 border-t border-[#d5dcd8] dark:border-[#253330] flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[#4b5f5a] dark:text-[#98aca7] mr-1">
                    Teammates:
                  </span>
                  {students.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      disabled={loading || demoLoadingRole !== null}
                      onClick={() =>
                        void handleDemoQuickAccess({ userId: u.id })
                      }
                      className="px-2 py-0.5 text-[11px] rounded-sm border border-[#d5dcd8] dark:border-[#253330] hover:border-blue-600/50 dark:hover:border-blue-400/50 hover:bg-[#eff2f0] dark:hover:bg-[#192422] active:scale-[0.98] transition-all duration-200 cursor-pointer"
                    >
                      {u.name.split(" ")[0]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <p className="text-[11px] text-center text-[#4b5f5a] dark:text-[#98aca7]">
          GroupProof · Every role counts. Every effort shows.
        </p>
      </div>
    </div>
  );
}
