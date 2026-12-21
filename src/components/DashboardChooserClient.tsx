"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { User } from "@/types/domain";
import { Navbar } from "./Navbar";
import { InternalBackdrop } from "./InternalBackdrop";

interface DashboardChooserClientProps {
  currentUser: User | null;
  demoMode: boolean;
}

const DEMO_STUDENTS = [
  {
    name: "Aarav Mehta",
    email: "aarav@demo.groupproof.local",
    roleLabel: "Team Leader",
    domains: "Coding · Testing · Presentation",
  },
  {
    name: "Riya Nair",
    email: "riya@demo.groupproof.local",
    roleLabel: "Member",
    domains: "Research · Documentation",
  },
  {
    name: "Kabir Sharma",
    email: "kabir@demo.groupproof.local",
    roleLabel: "Member",
    domains: "Testing · Video Editing · Coding",
  },
] as const;

export function DashboardChooserClient({
  currentUser,
  demoMode,
}: DashboardChooserClientProps) {
  const router = useRouter();
  const [studentListOpen, setStudentListOpen] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signInWithDemo = async (payload: {
    role: "teacher" | "student";
    demoEmail?: string;
    key: string;
  }) => {
    if (busyKey) return;
    setBusyKey(payload.key);
    setError(null);
    try {
      // Clear any previous session first so stale dashboard state never leaks
      await fetch("/api/auth/session", { method: "DELETE" });

      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: payload.role,
          demoEmail: payload.demoEmail,
        }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Unable to switch to selected dashboard.");
        return;
      }
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setError("Network error while switching dashboard session.");
    } finally {
      setBusyKey(null);
    }
  };

  const goToStandardLogin = async (role: "teacher" | "student") => {
    if (busyKey) return;
    setBusyKey(`login-${role}`);
    setError(null);
    try {
      // Clear prior session before entering credential login for a different role
      await fetch("/api/auth/session", { method: "DELETE" });
      router.push(`/login?role=${role}`);
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="relative isolate min-h-screen flex flex-col">
      <InternalBackdrop />
      <Navbar user={currentUser} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 text-white p-6 sm:p-8 shadow-lg shadow-teal-900/10">
          <div className="relative z-10 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider bg-white/15 backdrop-blur-sm border border-white/25 text-white">
              <LayoutDashboard className="w-3.5 h-3.5" />
              Dashboard Access
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Choose how you want to enter Group-Proof
            </h1>
            <p className="text-xs sm:text-sm text-teal-50/90 max-w-2xl">
              Select a role below to start a fresh, isolated session—replacing
              any previous account so dashboards never overlap.
            </p>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 48"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 right-0 w-full h-4 opacity-20 fill-white pointer-events-none"
          >
            <path d="M0,24 C360,48 1080,0 1440,28 L1440,48 L0,48 Z" />
          </svg>
        </section>

        {error && (
          <div
            role="alert"
            className="p-3.5 text-xs rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        {/* Two Primary Role Choices */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Choice 1: Log in as Teacher */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-6 space-y-5 shadow-sm hover:shadow-md transition-all duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-teal-600/10 text-teal-700 dark:text-teal-400 border border-teal-600/20">
                <BookOpenCheck className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
                Faculty Review
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Log in as Teacher
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Inspect team contribution distributions, Red Zone alerts,
                peer-flagged items, and private faculty viva review prompts.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              {demoMode && (
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() =>
                    void signInWithDemo({
                      role: "teacher",
                      demoEmail: "deshmukh@demo.groupproof.local",
                      key: "teacher-demo",
                    })
                  }
                  className="w-full inline-flex items-center justify-between gap-2 px-4 py-3 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-60 transition-all duration-200 cursor-pointer"
                >
                  <span className="text-left">
                    <span className="block">
                      {busyKey === "teacher-demo"
                        ? "Switching to Teacher Dashboard..."
                        : "Prof. Ananya Deshmukh (Demo)"}
                    </span>
                    <span className="block text-[10px] font-normal text-teal-100">
                      Instant faculty preview · Smart Campus Energy Monitor
                    </span>
                  </span>
                  {busyKey === "teacher-demo" ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  )}
                </button>
              )}

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void goToStandardLogin("teacher")}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:border-teal-400/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-700 dark:hover:text-teal-300 active:scale-[0.98] disabled:opacity-60 transition-all duration-200 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Sign in with Faculty Credentials</span>
              </button>
            </div>
          </div>

          {/* Choice 2: Log in as Student */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-6 space-y-5 shadow-sm hover:shadow-md transition-all duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-teal-600/10 text-teal-700 dark:text-teal-400 border border-teal-600/20">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
                Student Team
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Log in as Student
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Log multi-domain deliverables and invisible work, confirm
                teammates&apos; entries, and practice private viva prompts.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              {demoMode && (
                <button
                  type="button"
                  aria-expanded={studentListOpen}
                  onClick={() => setStudentListOpen((prev) => !prev)}
                  className="w-full inline-flex items-center justify-between gap-2 px-4 py-3 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-sm hover:shadow-md active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  <span>
                    {studentListOpen
                      ? "Select a Student Account"
                      : "Log in as Student (Choose Profile)"}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      studentListOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}

              {demoMode && studentListOpen && (
                <div className="space-y-2 pt-1">
                  {DEMO_STUDENTS.map((stu) => {
                    const isBusy = busyKey === stu.email;
                    return (
                      <button
                        key={stu.email}
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          void signInWithDemo({
                            role: "student",
                            demoEmail: stu.email,
                            key: stu.email,
                          })
                        }
                        className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60 hover:border-teal-500/60 hover:bg-teal-50/70 dark:hover:bg-teal-950/40 active:scale-[0.98] disabled:opacity-60 transition-all duration-200 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {stu.name}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
                              {stu.roleLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {stu.domains}
                          </p>
                        </div>
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 text-teal-600 animate-spin shrink-0" />
                        ) : (
                          <ArrowRight className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void goToStandardLogin("student")}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:border-teal-400/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-700 dark:hover:text-teal-300 active:scale-[0.98] disabled:opacity-60 transition-all duration-200 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Sign in with Student Credentials</span>
              </button>
            </div>
          </div>
        </section>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-4 py-3 flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <span>
            Switching between Teacher and Student profiles always revokes any
            prior session cookie before opening the selected dashboard.
          </span>
        </div>
      </main>
    </div>
  );
}
