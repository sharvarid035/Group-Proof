"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
} from "lucide-react";
import type { User } from "@/types/domain";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";

interface NavbarProps {
  user: User | null;
}

export function Navbar({ user }: NavbarProps) {
  const router = useRouter();
  const dashboardHref = user
    ? user.role === "teacher"
      ? "/teacher"
      : "/student"
    : "/login";

  const handleSignOut = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#d5dcd8] dark:border-[#253330] bg-white/95 dark:bg-[#121a18]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 min-w-0">
          {/* Logo always routes to public homepage "/" without logging out */}
          <BrandLogo />

          {user ? (
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-1 text-xs"
            >
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-transparent hover:border-blue-600/40 dark:hover:border-blue-400/40 hover:bg-[#eff2f0]/70 dark:hover:bg-[#192422]/70 text-[#4b5f5a] dark:text-[#98aca7] hover:text-[#102420] dark:hover:text-[#eef3f1] font-medium active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
                <span>Dashboard</span>
              </Link>
            </nav>
          ) : (
            <nav
              aria-label="Guest navigation"
              className="hidden sm:flex items-center gap-2 text-xs"
            >
              <Link
                href="/login"
                className="px-2.5 py-1.5 rounded-md text-[#4b5f5a] dark:text-[#98aca7] hover:text-[#102420] dark:hover:text-[#eef3f1] hover:bg-[#eff2f0]/60 dark:hover:bg-[#192422]/60 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="px-2.5 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] text-[#102420] dark:text-[#eef3f1] hover:border-blue-600/50 dark:hover:border-blue-400/50 hover:bg-[#eff2f0] dark:hover:bg-[#192422] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                Register
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] text-xs">
              {user.role === "teacher" ? (
                <BookOpenCheck className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
              ) : (
                <GraduationCap className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
              )}
              <span className="font-medium truncate max-w-[140px]">
                {user.name}
              </span>
              <span className="uppercase font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-[#0f766e]/10 text-[#0f766e] dark:bg-teal-500/15 dark:text-teal-300 border border-[#0f766e]/20">
                {user.role === "teacher" ? "Faculty" : "Student"}
              </span>
            </div>
          )}

          <ThemeToggle />

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] hover:border-rose-500/40 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-700 dark:hover:text-rose-300 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
