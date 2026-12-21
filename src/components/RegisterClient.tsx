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
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import type { User, UserRole } from "@/types/domain";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";

interface RegisterClientProps {
  demoMode?: boolean;
  initialRole?: "student" | "teacher";
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  facultyCode?: string;
}

export function RegisterClient({
  demoMode = true,
  initialRole = "student",
}: RegisterClientProps) {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"student" | "teacher">(
    initialRole
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [facultyCode, setFacultyCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [emailConflict, setEmailConflict] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalizedEmail = email.trim().toLowerCase();

  const validateClientFields = (): FieldErrors => {
    const errs: FieldErrors = {};
    const cleanName = name.trim().replace(/\s+/g, " ");
    if (cleanName.length < 2) {
      errs.name = "Please enter your full name (at least 2 characters).";
    }
    if (
      normalizedEmail.length < 5 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      errs.email = "Please enter a valid email address.";
    }
    if (password.length < 8) {
      errs.password = "Password must be at least 8 characters long.";
    } else if (password.length > 128) {
      errs.password = "Password must be 128 characters or fewer.";
    }
    if (accountType === "teacher" && !facultyCode.trim()) {
      errs.facultyCode =
        "Faculty registration requires an authorized provisioning code.";
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setError(null);
    setEmailConflict(false);
    const clientErrs = validateClientFields();
    if (Object.keys(clientErrs).length > 0) {
      setFieldErrors(clientErrs);
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      const cleanName = name.trim().replace(/\s+/g, " ");
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: normalizedEmail,
          password,
          accountType,
          facultyCode:
            accountType === "teacher" ? facultyCode.trim() : undefined,
        }),
      });
      const data = (await res.json()) as {
        user?: User;
        error?: string;
        code?: string;
        field?: keyof FieldErrors;
      };
      if (!res.ok || !data.user) {
        const msg = data.error ?? "Unable to register account.";
        if (res.status === 409 || data.code === "EMAIL_EXISTS") {
          setEmailConflict(true);
          setFieldErrors({ email: msg });
        } else if (data.field) {
          setFieldErrors({ [data.field]: msg });
        } else {
          setError(msg);
        }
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

  const handleDemoQuickAccess = async (role: UserRole) => {
    setDemoLoadingRole(role);
    setError(null);
    setFieldErrors({});
    setEmailConflict(false);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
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

  const loginCarryHref = normalizedEmail
    ? `/login?email=${encodeURIComponent(normalizedEmail)}&role=${accountType}`
    : `/login?role=${accountType}`;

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
            <Link
              href={loginCarryHref}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:border-teal-600/50 hover:text-teal-700 dark:hover:text-teal-300 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              Sign in
            </Link>
            <ThemeToggle />
          </div>
        </div>

        {/* Centered Elevated Card + Quick Demo Strip */}
        <div className="relative z-10 max-w-md w-full mx-auto my-auto py-8 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-xl shadow-slate-900/5 dark:shadow-black/35 backdrop-blur-sm p-7 sm:p-8 space-y-5">
            <div className="space-y-1.5 text-center sm:text-left">
              <p className="text-[11px] font-mono uppercase tracking-widest text-teal-700 dark:text-teal-400 font-semibold">
                Every role counts. Every effort shows.
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Create your account
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Students enroll directly. Faculty accounts verify with an
                authorized provisioning code.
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
                onClick={() => {
                  setAccountType("student");
                  setFieldErrors((prev) => ({ ...prev, facultyCode: undefined }));
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  accountType === "student"
                    ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-sm ring-1 ring-teal-600/20"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => setAccountType("teacher")}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  accountType === "teacher"
                    ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-sm ring-1 ring-teal-600/20"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span>Teacher</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
              {/* Full Name */}
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Full Name
                </label>
                <div
                  className={`flex items-center rounded-xl border bg-slate-50/70 dark:bg-slate-950/60 transition-all duration-200 ${
                    fieldErrors.name
                      ? "border-rose-500 ring-2 ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-700/80 focus-within:ring-2 focus-within:ring-teal-600/30 focus-within:border-teal-600 dark:focus-within:border-teal-500"
                  }`}
                >
                  <UserIcon className="w-4 h-4 ml-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                  <input
                    id="reg-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={
                      fieldErrors.name ? "reg-name-error" : undefined
                    }
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    placeholder={
                      accountType === "teacher"
                        ? "e.g., Prof. Meera Joshi"
                        : "e.g., Sneha Patil"
                    }
                    className="w-full px-3 py-2.5 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                {fieldErrors.name && (
                  <p
                    id="reg-name-error"
                    aria-live="polite"
                    className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Email Address
                </label>
                <div
                  className={`flex items-center rounded-xl border bg-slate-50/70 dark:bg-slate-950/60 transition-all duration-200 ${
                    fieldErrors.email
                      ? "border-rose-500 ring-2 ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-700/80 focus-within:ring-2 focus-within:ring-teal-600/30 focus-within:border-teal-600 dark:focus-within:border-teal-500"
                  }`}
                >
                  <Mail className="w-4 h-4 ml-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email ? "reg-email-error" : undefined
                    }
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailConflict(false);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          email: undefined,
                        }));
                      }
                    }}
                    placeholder="name@college.edu"
                    className="w-full px-3 py-2.5 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                {fieldErrors.email && (
                  <div
                    id="reg-email-error"
                    aria-live="polite"
                    className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 flex flex-wrap items-center gap-1.5"
                  >
                    <span>{fieldErrors.email}</span>
                    {emailConflict && (
                      <Link
                        href={loginCarryHref}
                        className="font-semibold text-teal-700 dark:text-teal-400 underline hover:text-teal-600"
                      >
                        Go to Sign In →
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div
                  className={`flex items-center rounded-xl border bg-slate-50/70 dark:bg-slate-950/60 transition-all duration-200 ${
                    fieldErrors.password
                      ? "border-rose-500 ring-2 ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-700/80 focus-within:ring-2 focus-within:ring-teal-600/30 focus-within:border-teal-600 dark:focus-within:border-teal-500"
                  }`}
                >
                  <Lock className="w-4 h-4 ml-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby="reg-password-hint"
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                      }
                    }}
                    placeholder="At least 8 characters"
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
                {fieldErrors.password ? (
                  <p
                    id="reg-password-hint"
                    aria-live="polite"
                    className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400"
                  >
                    {fieldErrors.password}
                  </p>
                ) : (
                  <p
                    id="reg-password-hint"
                    className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400"
                  >
                    Minimum 8 characters · hashed securely with salted scrypt.
                  </p>
                )}
              </div>

              {accountType === "teacher" && (
                <div className="p-3 rounded-xl border border-teal-600/30 bg-teal-600/5 space-y-1.5">
                  <label
                    htmlFor="reg-faculty-code"
                    className="block text-xs font-semibold text-teal-700 dark:text-teal-300"
                  >
                    Faculty Provisioning Code / Invite Token
                  </label>
                  <div
                    className={`flex items-center rounded-lg border bg-white dark:bg-slate-950 transition-all duration-200 ${
                      fieldErrors.facultyCode
                        ? "border-rose-500 ring-2 ring-rose-500/20"
                        : "border-slate-200 dark:border-slate-700 focus-within:ring-2 focus-within:ring-teal-600/30 focus-within:border-teal-600"
                    }`}
                  >
                    <KeyRound className="w-4 h-4 ml-3 text-teal-600 dark:text-teal-400 shrink-0" />
                    <input
                      id="reg-faculty-code"
                      type="text"
                      required
                      value={facultyCode}
                      aria-invalid={Boolean(fieldErrors.facultyCode)}
                      onChange={(e) => {
                        setFacultyCode(e.target.value);
                        if (fieldErrors.facultyCode) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            facultyCode: undefined,
                          }));
                        }
                      }}
                      placeholder="Provided by department coordinator"
                      className="w-full px-2.5 py-2 text-sm font-mono bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  {fieldErrors.facultyCode ? (
                    <p
                      aria-live="polite"
                      className="text-[11px] font-medium text-rose-600 dark:text-rose-400"
                    >
                      {fieldErrors.facultyCode}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Or use <strong>Try as Teacher</strong> below for instant
                      demo access without a code.
                    </p>
                  )}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="p-3 text-xs rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || demoLoadingRole !== null}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-md shadow-teal-900/15 hover:shadow-lg hover:shadow-teal-900/20 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Validating &amp; Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {accountType === "teacher"
                        ? "Sign Up as Teacher"
                        : "Sign Up as Student"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Already have an account?</span>
              <Link
                href={loginCarryHref}
                className="font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-600 dark:hover:text-teal-300 hover:underline transition-colors cursor-pointer"
              >
                Sign In →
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
                  onClick={() => void handleDemoQuickAccess("student")}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 hover:border-teal-600/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-800 dark:hover:text-teal-200 active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>
                    {demoLoadingRole === "student"
                      ? "Loading..."
                      : "Try as Student"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={loading || demoLoadingRole !== null}
                  onClick={() => void handleDemoQuickAccess("teacher")}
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
