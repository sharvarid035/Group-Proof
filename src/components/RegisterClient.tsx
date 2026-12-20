"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import type { User } from "@/types/domain";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";

export function RegisterClient() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"student" | "teacher">(
    "student"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [facultyCode, setFacultyCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          accountType,
          facultyCode: accountType === "teacher" ? facultyCode : undefined,
        }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Unable to register account.");
        return;
      }
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="text-xs px-3 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] hover:bg-[#eff2f0] dark:hover:bg-[#192422]"
            >
              Sign in
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-6 space-y-5">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
              Account Enrollment
            </p>
            <h1 className="text-xl font-bold tracking-tight mt-1">
              Create your GroupProof account
            </h1>
            <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-1">
              Student accounts enroll directly. Faculty accounts require an
              authorized provisioning code or single-use invite token.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAccountType("student")}
              className={`p-3 rounded-md border text-left text-xs transition-colors cursor-pointer ${
                accountType === "student"
                  ? "border-[#0f766e] bg-[#0f766e]/8 text-[#102420] dark:text-[#eef3f1]"
                  : "border-[#d5dcd8] dark:border-[#253330] text-[#4b5f5a] dark:text-[#98aca7]"
              }`}
            >
              <GraduationCap className="w-4 h-4 text-[#0f766e] dark:text-teal-400 mb-1" />
              <div className="font-semibold">Student Account</div>
              <div className="text-[11px] opacity-80">Standard enrollment</div>
            </button>
            <button
              type="button"
              onClick={() => setAccountType("teacher")}
              className={`p-3 rounded-md border text-left text-xs transition-colors cursor-pointer ${
                accountType === "teacher"
                  ? "border-[#0f766e] bg-[#0f766e]/8 text-[#102420] dark:text-[#eef3f1]"
                  : "border-[#d5dcd8] dark:border-[#253330] text-[#4b5f5a] dark:text-[#98aca7]"
              }`}
            >
              <BookOpenCheck className="w-4 h-4 text-[#0f766e] dark:text-teal-400 mb-1" />
              <div className="font-semibold">Faculty Account</div>
              <div className="text-[11px] opacity-80">Authorization required</div>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-medium mb-1"
              >
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  accountType === "teacher"
                    ? "e.g., Prof. Meera Joshi"
                    : "e.g., Sneha Patil"
                }
                className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium mb-1"
              >
                Email Address
              </label>
              <input
                id="reg-email"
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
                htmlFor="reg-password"
                className="block text-xs font-medium mb-1"
              >
                Password (min. 8 characters)
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              />
            </div>

            {accountType === "teacher" && (
              <div className="p-3 rounded-md border border-[#0f766e]/30 bg-[#0f766e]/5 space-y-1.5">
                <label
                  htmlFor="reg-faculty-code"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#0f766e] dark:text-teal-300"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Faculty Provisioning Code / Invite Token
                </label>
                <input
                  id="reg-faculty-code"
                  type="text"
                  required
                  value={facultyCode}
                  onChange={(e) => setFacultyCode(e.target.value)}
                  placeholder="Provided by department administrator"
                  className="w-full px-3 py-2 text-sm font-mono rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
                <p className="text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                  Verified server-side against single-use faculty invites or
                  <code className="font-mono"> FACULTY_REGISTRATION_CODE</code>.
                </p>
              </div>
            )}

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
              <span>
                {loading
                  ? "Creating account..."
                  : accountType === "teacher"
                  ? "Register as Faculty"
                  : "Register as Student"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-center text-[#4b5f5a] dark:text-[#98aca7]">
            Already enrolled?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#0f766e] dark:text-teal-400 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
