"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCheck,
  CirclePlay,
  CodeXml,
  FileCheck2,
  LogIn,
  MessageCircleQuestion,
  Plus,
  Sparkles,
  TestTubeDiagonal,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import type { UserRole } from "@/types/domain";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import s from "./landing.module.css";

const examples = [
  {
    label: "Research",
    icon: BookOpen,
    name: "Riya Nair",
    badge: "Invisible Work",
    title: "Choosing an anomaly threshold",
    work: "Synthesized six IEEE papers comparing rolling z-score thresholding with seasonal baselines for lecture hall HVAC loads.",
    evidence: "Literature review · Peer confirmed",
    question:
      "When would a seasonal baseline outperform a rolling z-score average?",
  },
  {
    label: "Development",
    icon: CodeXml,
    name: "Aarav Mehta",
    badge: "Deliverable",
    title: "Storing sensor readings",
    work: "Built the REST ingestion API and normalized SQLite schema for classroom energy readings and device registries.",
    evidence: "Pull request · Co-credited with Kabir",
    question: "How would you handle a duplicate reading from a noisy sensor?",
  },
  {
    label: "Debugging",
    icon: TestTubeDiagonal,
    name: "Kabir Sharma",
    badge: "Invisible Work",
    title: "Resolving concurrent SQLite locks",
    work: "Paired on tracing write contention during sensor bursts and switched batch inserts into WAL-mode transactions.",
    evidence: "Debugging session · Shared credit",
    question:
      "Which lock behavior changed after enabling WAL mode inside transactions?",
  },
  {
    label: "Presentation",
    icon: Video,
    name: "Kabir Sharma",
    badge: "Deliverable",
    title: "Showing the prototype in action",
    work: "Recorded and edited a three-minute walkthrough demonstrating live spike detection and dashboard alerts.",
    evidence: "Demo recording · Peer confirmed",
    question:
      "Which sequence best demonstrates how the system handles an unexpected spike?",
  },
];

const steps = [
  [
    FileCheck2,
    "Log every type of work",
    "Record code PRs, research synthesis, debugging sessions, mentoring, and failed experiments with supporting links.",
  ],
  [
    Users,
    "Confirm shared credit",
    "Tag co-contributors and let teammates confirm entries or flag items that need clarification before review day.",
  ],
  [
    MessageCircleQuestion,
    "Support fair viva review",
    "Students practice strictly on their own evidence. Faculty inspect records and optional review prompts separately.",
  ],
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
    "Yes. Use the Quick Demo Access options on the Sign In or Sign Up pages to explore the Smart Campus Energy Monitor sample project as a Student or Teacher in one click.",
  ],
  [
    "Does viva question generation require a live AI API key?",
    "No. GroupProof preserves a deterministic domain-aware fallback engine when no GEMINI_API_KEY is configured, and clearly labels which provider generated the output.",
  ],
];

export default function Landing({
  role,
  userName,
}: {
  role?: UserRole;
  userName?: string;
}) {
  const [index, setIndex] = useState(0);
  const item = examples[index];
  const dashboardHref = role
    ? role === "teacher"
      ? "/teacher"
      : "/student"
    : "/login";

  return (
    <div id="top" className={s.page}>
      <header className={s.wrap}>
        <BrandLogo />
        <div className={s.actions}>
          <ThemeToggle />
          {role ? (
            <Link className={s.primary} href={dashboardHref}>
              <span>Dashboard</span>
              <ArrowUpRight size={16} />
            </Link>
          ) : (
            <>
              <Link className={s.sign} href="/login">
                Sign In
              </Link>
              <Link className={s.primary} href="/register">
                <span>Sign Up</span>
                <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className={`${s.wrap} ${s.hero}`}>
          <div>
            <div className={s.kicker}>
              <span />
              Every role counts. Every effort shows.
            </div>
            <h1>
              Give credit where it&apos;s <em>due.</em>
            </h1>
            <p>
              Every role counts. Every effort shows. Connect coding, research,
              testing, debugging, and mentoring to verifiable evidence so every
              student team member is reviewed fairly.
            </p>
            <div className={s.buttons}>
              <Link className={s.primary} href={dashboardHref}>
                <span>
                  {role
                    ? `Open ${userName ? userName.split(" ")[0] + "'s " : ""}dashboard`
                    : "Explore workspace"}
                </span>
                <ArrowRight size={18} />
              </Link>
              <a className={s.secondary} href="#example">
                <CirclePlay size={18} />
                <span>See sample record</span>
              </a>
            </div>
          </div>
          <div className={s.heroVisual}>
            <Image
              src="/landing/team.webp"
              alt="Three students comparing code, research notes, and a testing checklist"
              width={1350}
              height={1066}
              priority
              unoptimized
            />
          </div>
        </section>

        <section id="how" className={s.how}>
          <div className={s.wrap}>
            <h2>How GroupProof works</h2>
            <div className={s.steps}>
              {steps.map(([Icon, title, copy]) => (
                <article key={title}>
                  <div className={s.stepIcon}>
                    <Icon size={22} strokeWidth={1.85} />
                  </div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="example" className={`${s.wrap} ${s.demo}`}>
          <div>
            <div className={s.kicker}>
              <span />
              Illustrative sample
            </div>
            <h2>One project, many ways to contribute</h2>
            <p>
              Preview example entries modeled on the Smart Campus Energy Monitor
              fictional demo project.
            </p>
            <div
              className={s.filters}
              role="group"
              aria-label="Sample contribution category"
            >
              {examples.map(({ label, icon: Icon }, i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <article className={s.record} aria-live="polite">
            <div className={s.recordTop}>
              <div className={s.by}>
                <span>
                  {item.name
                    .split(" ")
                    .map((v) => v[0])
                    .join("")}
                </span>
                <div>
                  <div className={s.byName}>{item.name}</div>
                  <div className={s.bySub}>Illustrative project entry</div>
                </div>
              </div>
              <span className={s.badge}>
                {item.badge === "Invisible Work" && <Sparkles size={11} />}
                {item.badge}
              </span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.work}</p>
            <div className={s.evidence}>
              <CheckCheck size={17} />
              <span>{item.evidence}</span>
            </div>
            <hr />
            <div className={s.vivaLabel}>Sample practice viva prompt</div>
            <p className={s.vivaQuestion}>{item.question}</p>
          </article>
        </section>

        <section id="faq" className={`${s.wrap} ${s.faq}`}>
          <h2>Common questions</h2>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                <span>{q}</span>
                <Plus size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>

      <footer className={`${s.wrap} ${s.footer}`}>
        <div className={s.footerBrand}>
          <BrandLogo />
          <span className={s.footerTagline}>
            Every role counts. Every effort shows.
          </span>
        </div>
        <Link className={s.footerCta} href={dashboardHref}>
          <span>{role ? "Open dashboard" : "Enter GroupProof"}</span>
          <ArrowRight size={16} />
        </Link>
      </footer>

      {/* Bottom-Right Sign In & Sign Up Floating Action Cluster with Hover Tooltips */}
      <div
        className="fixed bottom-5 right-5 z-30 flex items-center gap-2.5 p-1.5 rounded-xl border border-[#d5dcd8] dark:border-[#253330] bg-white/95 dark:bg-[#121a18]/95 backdrop-blur-md shadow-lg"
        aria-label="Account access"
      >
        <div className="relative group">
          <div
            role="tooltip"
            className="pointer-events-none absolute bottom-full right-0 mb-2.5 w-max max-w-[230px] rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#102420] dark:bg-[#eef3f1] px-2.5 py-1.5 text-[11px] font-medium text-white dark:text-[#102420] shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-200"
          >
            Sign in if you already have an account
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] text-[#102420] dark:text-[#eef3f1] hover:border-blue-600/50 dark:hover:border-blue-400/50 hover:bg-[#eff2f0] dark:hover:bg-[#192422] hover:shadow-sm active:scale-[0.98] transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <LogIn className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
            <span>Sign In</span>
          </Link>
        </div>

        <div className="relative group">
          <div
            role="tooltip"
            className="pointer-events-none absolute bottom-full right-0 mb-2.5 w-max max-w-[230px] rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#102420] dark:bg-[#eef3f1] px-2.5 py-1.5 text-[11px] font-medium text-white dark:text-[#102420] shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-200"
          >
            Sign up if you want to create a new account
          </div>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0f766e] text-white border border-[#0f766e] hover:bg-[#0b5d56] hover:border-[#0b5d56] hover:shadow-md active:scale-[0.98] transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Sign Up</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
