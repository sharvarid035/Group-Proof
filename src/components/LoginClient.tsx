"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import type { PublicUser, User, UserRole } from "@/types/domain";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";

interface LoginClientProps {
  currentUser: User | null;
  demoMode: boolean;
  demoUsers: PublicUser[];
  initialEmail?: string;
  initialRole?: UserRole;
}

export function LoginClient({
  currentUser,
  demoMode,
  demoUsers: initialDemoUsers,
  initialEmail = "",
  initialRole,
}: LoginClientProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    initialRole ?? currentUser?.role ?? "student"
  );
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [studentPickerOpen, setStudentPickerOpen] = useState(false);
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
    demoEmail?: string;
  }) => {
    setDemoLoadingRole(payload.demoEmail ?? payload.userId ?? payload.role ?? "demo");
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

  const DEMO_STUDENT_OPTIONS = [
    {
      name: "Aarav Mehta",
      email: "aarav@demo.groupproof.local",
      tag: "Team Leader",
    },
    {
      name: "Riya Nair",
      email: "riya@demo.groupproof.local",
      tag: "Research & Docs",
    },
    {
      name: "Kabir Sharma",
      email: "kabir@demo.groupproof.local",
      tag: "Testing & Demo",
    },
    {
      name: "Rohan Kulkarni",
      email: "rohan@demo.groupproof.local",
      tag: "Member",
    },
  ] as const;

  const fallbackMatchedStudents = demoUsers.filter((u) => u.role === "student");

  return (
    <div className="min-h-screen flex flex-col lg:flex-row items-stretch bg-slate-50 dark:bg-[#080d0c]">
      {/* Left Half (50%): Full-height team collaboration image */}
      <div className="relative w-full h-48 sm:h-56 lg:w-1/2 lg:h-auto lg:min-h-screen self-stretch shrink-0 overflow-hidden bg-slate-900">
        <Image
          src="/signup.jpg"
          alt="Students collaborating around a table with laptops and research notes"
          fill
          priority
          unoptimized
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-slate-950/15 pointer-events-none" />
      </div>

      {/* Right Half (50%): Ambient teal/slate mesh + elevated auth card */}
      <div className="relative w-full lg:w-1/2 flex flex-col justify-between px-5 sm:px-10 py-6 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(15,118,110,0.11),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(20,184,166,0.08),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(20,184,166,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(15,118,110,0.12),transparent_55%)]"
        />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <BrandLogo />
          <div className="flex items-center gap-2">
            {currentUser && (
              <Link
                href="/dashboard"
                className="text-xs px-3 py-1.5 rounded-lg bg-teal-700 text-white font-medium hover:bg-teal-600 active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-xs"
              >
                Dashboard →
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>

        {/* Centered Elevated Card + Quick Demo Strip */}
        <div className="relative z-10 max-w-md w-full mx-auto my-auto py-8 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-xl shadow-slate-900/5 dark:shadow-black/35 backdrop-blur-sm p-7 sm:p-8 space-y-6">
            <div className="space-y-1.5 text-center sm:text-left">
              <p className="text-[11px] font-mono uppercase tracking-widest text-teal-700 dark:text-teal-400 font-semibold">
                Every role counts. Every effort shows.
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Welcome back
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sign in to access your project ledger, peer confirmations, and
                viva preparation tools.
              </p>
            </div>

            {/* Segmented Student / Teacher Selector */}
            <div
              className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60"
              role="group"
              aria-label="Account role"
            >
              <button
                type="button"
                onClick={() => setSelectedRole("student")}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  selectedRole === "student"
                    ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-sm ring-1 ring-teal-600/20"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole("teacher")}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  selectedRole === "teacher"
                    ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-sm ring-1 ring-teal-600/20"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span>Teacher</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Email Address
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 focus-within:ring-2 focus-within:ring-teal-600/30 focus-within:border-teal-600 dark:focus-within:border-teal-500 transition-all duration-200">
                  <Mail className="w-4 h-4 ml-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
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
                    className="w-full px-3 py-2.5 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 focus-within:ring-2 focus-within:ring-teal-600/30 focus-within:border-teal-600 dark:focus-within:border-teal-500 transition-all duration-200">
                  <Lock className="w-4 h-4 ml-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3 py-2.5 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="px-3 py-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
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
                  className="p-3 text-xs rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || demoLoadingRole !== null}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-md shadow-teal-900/15 hover:shadow-lg hover:shadow-teal-900/20 active:scale-[0.99] disabled:opacity-50 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                <span>{loading ? "Signing in..." : "Sign In"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Want to switch between Teacher &amp; Student demo?</span>
              <Link
                href="/dashboard"
                className="font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-600 dark:hover:text-teal-300 hover:underline transition-colors cursor-pointer"
              >
                Dashboard Access →
              </Link>
            </div>
          </div>

          {/* Discreet Quick Demo Access Box */}
          {demoMode && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-sm p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Quick Demo Access</span>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
                  Judge Preview
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading || demoLoadingRole !== null}
                  aria-expanded={studentPickerOpen}
                  onClick={() => setStudentPickerOpen((prev) => !prev)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full border active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer ${
                    studentPickerOpen
                      ? "border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 shadow-xs"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 hover:border-teal-600/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-800 dark:hover:text-teal-200"
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Try as Student</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      studentPickerOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <button
                  type="button"
                  disabled={loading || demoLoadingRole !== null}
                  onClick={() => void handleDemoQuickAccess({ role: "teacher" })}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full border border-teal-600/35 bg-teal-600/10 text-teal-800 dark:text-teal-200 hover:bg-teal-700 hover:text-white hover:border-teal-700 active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                >
                  <BookOpenCheck className="w-3.5 h-3.5" />
                  <span>
                    {demoLoadingRole === "teacher"
                      ? "Loading..."
                      : "Try as Teacher"}
                  </span>
                </button>
              </div>

              {studentPickerOpen && (
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEMO_STUDENT_OPTIONS.map((stu) => {
                    const matched = fallbackMatchedStudents.find(
                      (u) => u.name.toLowerCase() === stu.name.toLowerCase()
                    );
                    const isLoadingThis =
                      demoLoadingRole === stu.email ||
                      (matched && demoLoadingRole === matched.id);
                    return (
                      <button
                        key={stu.email}
                        type="button"
                        disabled={loading || demoLoadingRole !== null}
                        onClick={() =>
                          void handleDemoQuickAccess(
                            matched
                              ? { userId: matched.id }
                              : { role: "student", demoEmail: stu.email }
                          )
                        }
                        className="flex items-center justify-between gap-2 px-3 py-2 text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60 shadow-xs hover:border-teal-500 hover:bg-teal-50/70 dark:hover:bg-teal-950/40 hover:shadow-sm active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {isLoadingThis ? "Signing in..." : stu.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {stu.tag}
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <p className="relative z-10 text-[11px] text-center text-slate-500 dark:text-slate-400">
          GroupProof · Every role counts. Every effort shows.
        </p>
      </div>
    </div>
  );
}
