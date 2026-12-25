"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Sparkles,
  User as UserIcon,
  UserPlus,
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

type AuthCardMode = "choice" | "signin" | "register";

interface RegisterFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  facultyCode?: string;
}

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

export function LoginClient({
  currentUser,
  demoMode,
  demoUsers: initialDemoUsers,
  initialEmail = "",
  initialRole,
}: LoginClientProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthCardMode>(
    initialEmail ? "signin" : "choice"
  );

  // Sign In state
  const [loginEmail, setLoginEmail] = useState(initialEmail);
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Create Account state
  const [accountType, setAccountType] = useState<"student" | "teacher">(
    initialRole ?? currentUser?.role ?? "student"
  );
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [facultyCode, setFacultyCode] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [regFieldErrors, setRegFieldErrors] = useState<RegisterFieldErrors>({});
  const [regEmailConflict, setRegEmailConflict] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Quick Demo Access state
  const [studentPickerOpen, setStudentPickerOpen] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<string | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoUsers] = useState<PublicUser[]>(initialDemoUsers);

  const anyBusy = loginLoading || regLoading || demoLoadingRole !== null;
  const fallbackMatchedStudents = demoUsers.filter((u) => u.role === "student");

  const normalizedRegEmail = regEmail.trim().toLowerCase();
  const passwordReady = regPassword.length >= 8 && regPassword.length <= 128;

  const switchMode = (next: AuthCardMode) => {
    setMode(next);
    setLoginError(null);
    setRegError(null);
    setDemoError(null);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (anyBusy) return;
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim().toLowerCase(),
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setLoginError(data.error ?? "Invalid email or password.");
        return;
      }
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoginLoading(false);
    }
  };

  const validateRegistration = (): RegisterFieldErrors => {
    const errs: RegisterFieldErrors = {};
    const cleanName = regName.trim().replace(/\s+/g, " ");
    if (cleanName.length < 2) {
      errs.name = "Please enter your full name (at least 2 characters).";
    }
    if (
      normalizedRegEmail.length < 5 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedRegEmail)
    ) {
      errs.email = "Please enter a valid email address.";
    }
    if (regPassword.length < 8) {
      errs.password = "Password must be at least 8 characters long.";
    } else if (regPassword.length > 128) {
      errs.password = "Password must be 128 characters or fewer.";
    }
    if (accountType === "teacher" && !facultyCode.trim()) {
      errs.facultyCode =
        "Faculty registration requires an authorized provisioning code.";
    }
    return errs;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (anyBusy) return;

    setRegError(null);
    setRegEmailConflict(false);
    const errs = validateRegistration();
    if (Object.keys(errs).length > 0) {
      setRegFieldErrors(errs);
      return;
    }

    setRegFieldErrors({});
    setRegLoading(true);
    try {
      const cleanName = regName.trim().replace(/\s+/g, " ");
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: normalizedRegEmail,
          password: regPassword,
          accountType,
          facultyCode:
            accountType === "teacher" ? facultyCode.trim() : undefined,
        }),
      });
      const data = (await res.json()) as {
        user?: User;
        error?: string;
        code?: string;
        field?: keyof RegisterFieldErrors;
      };
      if (!res.ok || !data.user) {
        const msg = data.error ?? "Unable to create account.";
        if (res.status === 409 || data.code === "EMAIL_EXISTS") {
          setRegEmailConflict(true);
          setRegFieldErrors({ email: msg });
        } else if (data.field) {
          setRegFieldErrors({ [data.field]: msg });
        } else {
          setRegError(msg);
        }
        return;
      }
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setRegError("Network error while creating account.");
    } finally {
      setRegLoading(false);
    }
  };

  const handleDemoQuickAccess = async (payload: {
    role?: UserRole;
    userId?: string;
    demoEmail?: string;
  }) => {
    if (anyBusy) return;
    setDemoLoadingRole(
      payload.demoEmail ?? payload.userId ?? payload.role ?? "demo"
    );
    setDemoError(null);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setDemoError(data.error ?? "Unable to start demo session.");
        return;
      }
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setDemoError("Network error while starting demo session.");
    } finally {
      setDemoLoadingRole(null);
    }
  };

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

      {/* Right Half (50%): Soft mint/teal background + single centered white card */}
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

        {/* Single Centered Dynamic Card + Quick Demo Strip */}
        <div className="relative z-10 max-w-md w-full mx-auto my-auto py-8 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-xl shadow-slate-900/5 dark:shadow-black/35 backdrop-blur-sm p-7 sm:p-8 space-y-6">
            {/* VIEW 1: INITIAL CHOICE */}
            {mode === "choice" && (
              <>
                <div className="space-y-1.5 text-center sm:text-left">
                  <p className="text-[11px] font-mono uppercase tracking-widest text-teal-700 dark:text-teal-400 font-semibold">
                    Every role counts. Every effort shows.
                  </p>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    Welcome back
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sign in to your existing account or create a new one to
                    track your group project evidence.
                  </p>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="w-full inline-flex items-center justify-between gap-3 px-4 py-3.5 text-left rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-md shadow-teal-900/15 hover:shadow-lg hover:shadow-teal-900/20 active:scale-[0.99] transition-all duration-200 cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 shrink-0">
                        <UserPlus className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">
                          Create a new account
                        </span>
                        <span className="block text-[11px] text-teal-100">
                          Register as a new Student or Teacher
                        </span>
                      </span>
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="w-full inline-flex items-center justify-between gap-3 px-4 py-3.5 text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 hover:border-teal-500/60 hover:bg-teal-50/70 dark:hover:bg-teal-950/40 active:scale-[0.99] transition-all duration-200 cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-teal-600/10 text-teal-700 dark:text-teal-400 shrink-0">
                        <LogIn className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">
                          Sign in
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                          Continue with your registered email &amp; password
                        </span>
                      </span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  </button>
                </div>
              </>
            )}

            {/* VIEW 2: SIGN IN */}
            {mode === "signin" && (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => switchMode("choice")}
                      className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className="font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Create account →
                    </button>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-mono uppercase tracking-widest text-teal-700 dark:text-teal-400 font-semibold">
                      Every role counts. Every effort shows.
                    </p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                      Sign in
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Verify your email and password to access your workspace.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSignIn} className="space-y-4">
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
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="name@college.edu"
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
                        type={showLoginPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full px-3 py-2.5 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={
                          showLoginPassword ? "Hide password" : "Show password"
                        }
                        className="px-3 py-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <div
                      role="alert"
                      className="p-3 text-xs rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                    >
                      {loginError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={anyBusy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-md shadow-teal-900/15 hover:shadow-lg hover:shadow-teal-900/20 active:scale-[0.99] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                  >
                    {loginLoading && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>{loginLoading ? "Signing in..." : "Sign In"}</span>
                    {!loginLoading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </>
            )}

            {/* VIEW 3: CREATE A NEW ACCOUNT */}
            {mode === "register" && (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => switchMode("choice")}
                      className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode("signin")}
                      className="font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Sign in →
                    </button>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-mono uppercase tracking-widest text-teal-700 dark:text-teal-400 font-semibold">
                      Every role counts. Every effort shows.
                    </p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                      Create a new account
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Students enroll directly. Teachers verify with a faculty
                      provisioning code.
                    </p>
                  </div>
                </div>

                {/* Student / Teacher Segmented Toggle */}
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60"
                  role="group"
                  aria-label="Account role"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAccountType("student");
                      setRegFieldErrors((prev) => ({
                        ...prev,
                        facultyCode: undefined,
                      }));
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

                <form
                  onSubmit={handleRegister}
                  noValidate
                  className="space-y-3.5"
                >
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
                        regFieldErrors.name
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
                        value={regName}
                        aria-invalid={Boolean(regFieldErrors.name)}
                        aria-describedby={
                          regFieldErrors.name ? "reg-name-error" : undefined
                        }
                        onChange={(e) => {
                          setRegName(e.target.value);
                          if (regFieldErrors.name) {
                            setRegFieldErrors((prev) => ({
                              ...prev,
                              name: undefined,
                            }));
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
                    {regFieldErrors.name && (
                      <p
                        id="reg-name-error"
                        aria-live="polite"
                        className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400"
                      >
                        {regFieldErrors.name}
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
                        regFieldErrors.email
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
                        value={regEmail}
                        aria-invalid={Boolean(regFieldErrors.email)}
                        aria-describedby={
                          regFieldErrors.email ? "reg-email-error" : undefined
                        }
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          setRegEmailConflict(false);
                          if (regFieldErrors.email) {
                            setRegFieldErrors((prev) => ({
                              ...prev,
                              email: undefined,
                            }));
                          }
                        }}
                        placeholder="name@college.edu"
                        className="w-full px-3 py-2.5 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                      />
                    </div>
                    {regFieldErrors.email && (
                      <div
                        id="reg-email-error"
                        aria-live="polite"
                        className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 flex flex-wrap items-center gap-1.5"
                      >
                        <span>{regFieldErrors.email}</span>
                        {regEmailConflict && (
                          <button
                            type="button"
                            onClick={() => {
                              setLoginEmail(normalizedRegEmail);
                              switchMode("signin");
                            }}
                            className="font-semibold text-teal-700 dark:text-teal-400 underline hover:text-teal-600 cursor-pointer"
                          >
                            Sign in instead →
                          </button>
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
                        regFieldErrors.password
                          ? "border-rose-500 ring-2 ring-rose-500/20"
                          : "border-slate-200 dark:border-slate-700/80 focus-within:ring-2 focus-within:ring-teal-600/30 focus-within:border-teal-600 dark:focus-within:border-teal-500"
                      }`}
                    >
                      <Lock className="w-4 h-4 ml-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      <input
                        id="reg-password"
                        type={showRegPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={regPassword}
                        aria-invalid={Boolean(regFieldErrors.password)}
                        aria-describedby="reg-password-hint"
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          if (regFieldErrors.password) {
                            setRegFieldErrors((prev) => ({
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
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={
                          showRegPassword ? "Hide password" : "Show password"
                        }
                        className="px-3 py-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        {showRegPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p
                      id="reg-password-hint"
                      aria-live="polite"
                      className={`mt-1.5 text-[11px] font-medium ${
                        regFieldErrors.password
                          ? "text-rose-600 dark:text-rose-400"
                          : passwordReady
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {regFieldErrors.password
                        ? regFieldErrors.password
                        : passwordReady
                        ? "Password length looks good (8–128 characters)."
                        : "Must be 8–128 characters long."}
                    </p>
                  </div>

                  {/* Faculty Provisioning Code */}
                  {accountType === "teacher" && (
                    <div>
                      <label
                        htmlFor="reg-faculty-code"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Faculty Provisioning Code
                      </label>
                      <div
                        className={`flex items-center rounded-xl border bg-slate-50/70 dark:bg-slate-950/60 transition-all duration-200 ${
                          regFieldErrors.facultyCode
                            ? "border-rose-500 ring-2 ring-rose-500/20"
                            : "border-slate-200 dark:border-slate-700/80 focus-within:ring-2 focus-within:ring-teal-600/30 focus-within:border-teal-600 dark:focus-within:border-teal-500"
                        }`}
                      >
                        <KeyRound className="w-4 h-4 ml-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        <input
                          id="reg-faculty-code"
                          type="text"
                          value={facultyCode}
                          aria-invalid={Boolean(regFieldErrors.facultyCode)}
                          aria-describedby={
                            regFieldErrors.facultyCode
                              ? "reg-faculty-error"
                              : undefined
                          }
                          onChange={(e) => {
                            setFacultyCode(e.target.value);
                            if (regFieldErrors.facultyCode) {
                              setRegFieldErrors((prev) => ({
                                ...prev,
                                facultyCode: undefined,
                              }));
                            }
                          }}
                          placeholder="Enter authorized faculty invite code"
                          className="w-full px-3 py-2.5 text-sm font-mono bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                        />
                      </div>
                      {regFieldErrors.facultyCode && (
                        <p
                          id="reg-faculty-error"
                          aria-live="polite"
                          className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400"
                        >
                          {regFieldErrors.facultyCode}
                        </p>
                      )}
                    </div>
                  )}

                  {regError && (
                    <div
                      role="alert"
                      className="p-3 text-xs rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                    >
                      {regError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={anyBusy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-md shadow-teal-900/15 hover:shadow-lg hover:shadow-teal-900/20 active:scale-[0.99] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                  >
                    {regLoading && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>
                      {regLoading ? "Creating account..." : "Create Account"}
                    </span>
                    {!regLoading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </>
            )}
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

              {demoError && (
                <div
                  role="alert"
                  className="p-2.5 text-xs rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                >
                  {demoError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={anyBusy}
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
                  disabled={anyBusy}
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
                        disabled={anyBusy}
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
