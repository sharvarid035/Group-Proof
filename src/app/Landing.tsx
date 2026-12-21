"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCheck,
  CodeXml,
  Compass,
  Layers,
  LayoutDashboard,
  LogIn,
  MessageCircleQuestion,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { UserRole } from "@/types/domain";
import { BrandLogo } from "@/components/BrandLogo";
import { FirstVisitTour, TOUR_STORAGE_KEY } from "@/components/FirstVisitTour";
import { ThemeToggle } from "@/components/ThemeToggle";

const pillars = [
  { label: "Code & Docs", icon: CodeXml },
  { label: "Peer Proof", icon: CheckCheck },
  { label: "Fair Viva", icon: ShieldCheck },
] as const;

const featureGrid = [
  {
    title: "Multi-Domain Evidence",
    description: "Log code, research, docs, and testing.",
    icon: Layers,
  },
  {
    title: "Invisible Work",
    description: "Capture mentoring, debugging, and coordination.",
    icon: Sparkles,
  },
  {
    title: "Red Zone Alerts",
    description: "Spot workload imbalances early.",
    icon: AlertTriangle,
  },
  {
    title: "Role-Separated Viva",
    description: "Private student practice & teacher audit prompts.",
    icon: MessageCircleQuestion,
  },
] as const;

const faq = [
  [
    "What if my contribution is not on GitHub?",
    "Log offline research, mentoring, debugging, testing, hardware work, or presentation artifacts with a summary and optional link. Teammates can confirm shared credit.",
  ],
  [
    "Does GroupProof automatically grade students or detect misconduct?",
    "No. Faculty remain completely responsible for assessment. Red Zone warnings and viva prompts are review signals for conversation, never automatic penalties.",
  ],
  [
    "Can I explore the platform before creating a class project?",
    "Yes. Click Dashboard or Sign In to explore the Smart Campus Energy Monitor sample project as a Student or Teacher in one click.",
  ],
  [
    "Does viva question generation require a live AI API key?",
    "No. GroupProof preserves a deterministic domain-aware fallback engine when no GEMINI_API_KEY is configured, and clearly labels which provider generated the output.",
  ],
] as const;

export default function Landing({
  role,
}: {
  role?: UserRole;
  userName?: string;
}) {
  const dashboardHref = "/dashboard";
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(TOUR_STORAGE_KEY);
      if (!seen) {
        setTourOpen(true);
      }
    } catch {
      // Ignore storage access failures in restricted environments
    }
  }, []);

  const dismissTour = useCallback(() => {
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access failures
    }
    setTourOpen(false);
  }, []);

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-[#f6f7f5] text-[#102420] dark:bg-[#0b100f] dark:text-[#eef3f1]"
    >
      {tourOpen && <FirstVisitTour onDismiss={dismissTour} />}

      {/* Minimal Header (Logo left; Theme, Sign In, and Dashboard right — NO Sign Up) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-[#0e1513]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <span data-tour-id="tour-logo" className="inline-flex">
            <BrandLogo />
          </span>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              data-tour-id="tour-signin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-400/60 dark:hover:border-teal-500/50 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700 dark:hover:text-teal-300 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
              <span>Sign In</span>
            </Link>
            <Link
              href={dashboardHref}
              data-tour-id="tour-dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-xs hover:shadow-md active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* SECTION 1: Full-Width Top Banner with Deep Teal-Slate Overlay & Wavy Bottom Divider */}
        <section className="relative overflow-hidden bg-slate-950">
          <Image
            src="/banner.png"
            alt="Student project desk with laptop, notebook, and analytics charts"
            fill
            priority
            unoptimized
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-teal-950/75 to-slate-900/65"
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-28 sm:pt-24 sm:pb-36">
            <div className="max-w-3xl space-y-5">
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-white">
                Group-Proof
              </h1>
              <p className="text-xl md:text-2xl font-medium text-teal-200">
                Every role counts. Every effort shows.
              </p>
              <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-2xl">
                Group-Proof tracks every contribution in student group
                projects—not just GitHub commits. Log research, documentation,
                testing, and behind-the-scenes mentoring with verifiable proof,
                automated workload-imbalance alerts, and role-separated viva
                prep.
              </p>

              {/* 3 Minimal Pillar Pills */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {pillars.map(({ label, icon: Icon }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold text-teal-100 bg-white/10 border border-teal-200/25 backdrop-blur-sm hover:bg-white/15 hover:border-teal-200/45 transition-all duration-200"
                  >
                    <Icon className="w-3.5 h-3.5 text-teal-300" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>

              {role && (
                <div className="pt-2">
                  <Link
                    href={dashboardHref}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-teal-600 text-white hover:bg-teal-500 hover:shadow-lg active:scale-[0.98] transition-all duration-200 cursor-pointer"
                  >
                    <span>Open Dashboard Access</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Smooth Wavy SVG Divider into Section 2 */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none"
          >
            <svg
              viewBox="0 0 1440 96"
              preserveAspectRatio="none"
              className="w-full h-12 sm:h-16 md:h-20 block fill-[#f6f7f5] dark:fill-[#0b100f]"
            >
              <path d="M0,48 C240,96 480,96 720,54 C960,12 1200,12 1440,56 L1440,96 L0,96 Z" />
            </svg>
          </div>
        </section>

        {/* SECTION 2: Visual Left + Story & 2x2 Feature Grid Right */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Collaboration Illustration with Soft Teal Backdrop Glow */}
            <div className="lg:col-span-5 relative flex justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-full bg-teal-500/15 dark:bg-teal-400/15 blur-2xl"
              />
              <div className="relative w-full max-w-md rounded-2xl shadow-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-teal-600/45 dark:hover:border-teal-400/45 hover:shadow-xl transition-all duration-300">
                <Image
                  src="/team-illustration.png"
                  alt="Three students collaborating across coding, research notes, and a verification checklist"
                  width={1024}
                  height={800}
                  unoptimized
                  className="w-full h-auto block"
                />
              </div>
            </div>

            {/* Right Column: Pull-Quote Headline + Story + 2x2 Feature Grid */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-tight">
                  &ldquo;See all the work, not just the commits.&rdquo;
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Group-Proof gives teammates fair credit for research,
                  debugging, slides, and coordination while giving teachers an
                  evidence-backed audit view without guesswork.
                </p>
              </div>

              <div
                data-tour-id="tour-workspace"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
              >
                {featureGrid.map(({ title, description, icon: Icon }) => (
                  <article
                    key={title}
                    className="group rounded-xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-2 hover:border-teal-600/50 dark:hover:border-teal-400/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-teal-600/10 text-[#0f766e] dark:text-teal-400 border border-teal-600/20 group-hover:bg-[#0f766e] group-hover:text-white transition-colors duration-200">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Common Questions (FAQ) Accordion */}
        <section
          id="faq"
          className="border-t border-slate-200/80 dark:border-slate-800 bg-[#ebf0ed]/60 dark:bg-[#101816]/80 py-14 sm:py-16"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-center text-slate-900 dark:text-slate-50">
              Common questions
            </h2>
            <div className="rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900/90 divide-y divide-slate-200/80 dark:divide-slate-800 px-5 sm:px-6 shadow-xs">
              {faq.map(([q, a]) => (
                <details key={q} className="group">
                  <summary className="flex items-center justify-between gap-4 py-4 text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer list-none hover:text-[#0f766e] dark:hover:text-teal-400 transition-colors">
                    <span>{q}</span>
                    <Plus className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 transition-transform duration-200 group-open:rotate-45" />
                  </summary>
                  <p className="pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-[#f6f7f5] dark:bg-[#0b100f]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <BrandLogo />
            <span className="text-xs text-slate-500 dark:text-slate-400 sm:border-l sm:border-slate-300 dark:sm:border-slate-700 sm:pl-3">
              Every role counts. Every effort shows.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-400/60 dark:hover:border-teal-500/50 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-700 dark:hover:text-teal-300 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Take Quick Tour</span>
            </button>
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200 border border-transparent hover:border-teal-600/40 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 hover:text-[#0f766e] dark:hover:text-teal-400 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
