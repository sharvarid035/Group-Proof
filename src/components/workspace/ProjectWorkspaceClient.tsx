"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Flag,
  GitFork,
  Info,
  KeyRound,
  Layers,
  LayoutDashboard,
  MessageSquareMore,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import type {
  Contribution,
  InvitationCodeRecord,
  PeerConfirmation,
  ProjectAnalytics,
  ProjectMember,
  ProjectMemberRole,
  SafeProjectPayload,
  TeacherProjectLink,
  User,
} from "@/types/domain";
import { Navbar } from "@/components/Navbar";
import { InternalBackdrop } from "@/components/InternalBackdrop";
import { RedZoneBanner } from "@/components/RedZoneBanner";
import { ContributionBreakdownChart } from "@/components/contributions/ContributionBreakdownChart";
import { ConsistencyTimeline } from "@/components/ConsistencyTimeline";
import { ContributionForm } from "@/components/ContributionForm";
import { ActivityFeed } from "@/components/ActivityFeed";
import { ProjectDnaPanel } from "@/components/dna/ProjectDnaPanel";
import { VivaPanel } from "@/components/VivaPanel";
import { GuidedTour, type GuidedTourStep } from "@/components/GuidedTour";

export type WorkspaceTab = "overview" | "log" | "feed" | "dna" | "viva" | "team";

const STUDENT_WORKSPACE_TOUR_STEPS: readonly GuidedTourStep[] = [
  {
    id: "overview",
    targetId: "tour-ws-overview",
    title: "Overview",
    description:
      "Track team contribution proportions by domain, weekly consistency cadence, and automated Red Zone balance alerts.",
  },
  {
    id: "log",
    targetId: "tour-ws-log",
    title: "Log Evidence",
    description:
      "Record code commits, /proof/ artifacts, docs, or invisible work (debugging, mentoring, failed trials) with teammate shout-outs.",
  },
  {
    id: "feed",
    targetId: "tour-ws-feed",
    title: "Project Evidence Feed",
    description:
      "Browse, search, and verify team proofs—inspect inline hardware photos and .DOCX excerpts, open Proof Inspector, or confirm peer logs.",
  },
  {
    id: "dna",
    targetId: "tour-ws-dna",
    title: "Project DNA",
    description:
      "Explore how research, code, defects, hardware tests, and Canva slides connect upstream and downstream across the team.",
  },
  {
    id: "viva",
    targetId: "tour-ws-viva",
    title: "AI Viva",
    description:
      "Generate private practice questions grounded strictly in your own logged work—without ever exposing faculty audit questions.",
  },
  {
    id: "team",
    targetId: "tour-ws-team",
    title: "Team & Settings",
    description:
      "Manage your assigned project domains, inspect team members and mentors, and rotate or revoke invite codes.",
  },
];

const WORKSPACE_TABS: {
  id: WorkspaceTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "log", label: "Log Evidence", icon: PlusCircle },
  { id: "feed", label: "Project Evidence Feed", icon: FileText },
  { id: "dna", label: "Project DNA", icon: GitFork },
  { id: "viva", label: "AI Viva", icon: MessageSquareMore },
  { id: "team", label: "Team & Settings", icon: Users },
];

interface ProjectWorkspaceClientProps {
  user: User;
  project: SafeProjectPayload;
  memberRole: ProjectMemberRole | null;
  initialMembers: ProjectMember[];
  initialTeachers: TeacherProjectLink[];
  initialContributions: Contribution[];
  initialAnalytics: ProjectAnalytics;
  initialInviteCodes: InvitationCodeRecord[];
  initialTab?: string;
}

export function ProjectWorkspaceClient({
  user,
  project: initialProject,
  memberRole,
  initialMembers,
  initialTeachers,
  initialContributions,
  initialAnalytics,
  initialInviteCodes,
  initialTab,
}: ProjectWorkspaceClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTabParam = searchParams.get("tab") ?? initialTab ?? "overview";
  // Map legacy ?tab=contributions gracefully to "feed"
  const normalizedParam =
    rawTabParam === "contributions" ? "feed" : rawTabParam;
  const activeTab: WorkspaceTab = WORKSPACE_TABS.some(
    (t) => t.id === normalizedParam
  )
    ? (normalizedParam as WorkspaceTab)
    : "overview";

  const [project, setProject] = useState<SafeProjectPayload>(initialProject);
  const [members, setMembers] = useState<ProjectMember[]>(initialMembers);
  const [teachers, setTeachers] = useState<TeacherProjectLink[]>(initialTeachers);
  const [contributions, setContributions] =
    useState<Contribution[]>(initialContributions);
  const [analytics, setAnalytics] =
    useState<ProjectAnalytics>(initialAnalytics);
  const [inviteCodes, setInviteCodes] =
    useState<InvitationCodeRecord[]>(initialInviteCodes);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [savingDomains, setSavingDomains] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [busyCodeRole, setBusyCodeRole] = useState<string | null>(null);

  const canManageCodes = user.role === "teacher" || memberRole === "leader";
  const currentMember = members.find((m) => m.userId === user.id);

  const switchTab = (tab: WorkspaceTab) => {
    router.replace(`/projects/${project.id}?tab=${tab}`, { scroll: false });
  };

  const reloadWorkspace = async () => {
    setWorkspaceError(null);
    const res = await fetch(`/api/projects/${project.id}`);
    if (res.ok) {
      const data = (await res.json()) as {
        project: SafeProjectPayload;
        members: ProjectMember[];
        teachers: TeacherProjectLink[];
        contributions: Contribution[];
        analytics: ProjectAnalytics;
      };
      setProject(data.project);
      setMembers(data.members);
      setTeachers(data.teachers ?? []);
      setContributions(data.contributions);
      setAnalytics(data.analytics);
    }
  };

  const refreshCodes = async () => {
    if (!canManageCodes) return;
    const res = await fetch(`/api/projects/${project.id}/invites`);
    if (res.ok) {
      const data = (await res.json()) as { codes: InvitationCodeRecord[] };
      setInviteCodes(data.codes);
    }
  };

  const rotateCode = async (role: "student" | "teacher") => {
    setBusyCodeRole(role);
    setWorkspaceError(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/invites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, expiresInDays: 30 }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setWorkspaceError(data.error ?? "Unable to rotate invite code.");
        return;
      }
      await Promise.all([refreshCodes(), reloadWorkspace()]);
    } finally {
      setBusyCodeRole(null);
    }
  };

  const revokeCode = async (codeId: string) => {
    setWorkspaceError(null);
    const res = await fetch(`/api/projects/${project.id}/invites`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codeId }),
    });
    if (!res.ok) {
      setWorkspaceError("Unable to revoke invitation code.");
      return;
    }
    await refreshCodes();
  };

  const handleReviewUpdated = (
    contributionId: string,
    confirmations: PeerConfirmation[]
  ) => {
    setContributions((prev) =>
      prev.map((c) => (c.id === contributionId ? { ...c, confirmations } : c))
    );
    void reloadWorkspace();
  };

  const toggleMyDomain = async (domain: string) => {
    if (!currentMember || savingDomains) return;
    const nextDomains = currentMember.domains.includes(domain)
      ? currentMember.domains.filter((d) => d !== domain)
      : [...currentMember.domains, domain];

    setSavingDomains(true);
    setWorkspaceError(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/members/domains`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domains: nextDomains }),
      });
      if (!res.ok) {
        setWorkspaceError("Failed to update assigned domains.");
        return;
      }
      await reloadWorkspace();
    } finally {
      setSavingDomains(false);
    }
  };

  const copyCode = (val: string) => {
    void navigator.clipboard?.writeText(val);
    setCopiedCode(val);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  return (
    <div className="relative isolate min-h-screen flex flex-col">
      <InternalBackdrop />
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={user.role === "teacher" ? "/teacher" : "/student"}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              Back to{" "}
              {user.role === "teacher"
                ? "Faculty Dashboard"
                : "Student Hub"}
            </span>
          </Link>
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
            {user.role === "teacher"
              ? "Authorized Faculty Mentor"
              : memberRole === "leader"
              ? "Team Leader"
              : "Team Member"}
          </span>
        </div>

        {/* Gradient Project Header Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 text-white p-6 sm:p-7 shadow-lg shadow-teal-900/10 space-y-4">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                  {project.name}
                </h1>
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-white border border-white/25">
                  {members.length}/{project.teamSize} Students
                </span>
              </div>
              <p className="text-xs sm:text-sm text-teal-50/90 leading-relaxed">
                {project.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyCode(project.studentInviteCode)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-full bg-white/15 backdrop-blur-sm text-white border border-white/25 hover:bg-white/25 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                title="Copy Student Invite Code"
              >
                <span className="text-teal-100">Student:</span>
                <span className="font-mono font-semibold">
                  {project.studentInviteCode}
                </span>
                {copiedCode === project.studentInviteCode ? (
                  <Check className="w-3.5 h-3.5 text-emerald-200" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-teal-100" />
                )}
              </button>

              {canManageCodes && project.teacherShareCode && (
                <button
                  type="button"
                  onClick={() => copyCode(project.teacherShareCode!)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-full bg-white/15 backdrop-blur-sm text-white border border-white/25 hover:bg-white/25 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                  title="Copy Teacher Share Code"
                >
                  <span className="text-teal-100">Faculty:</span>
                  <span className="font-mono font-semibold">
                    {project.teacherShareCode}
                  </span>
                  {copiedCode === project.teacherShareCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-200" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-teal-100" />
                  )}
                </button>
              )}
            </div>
          </div>

          <svg
            aria-hidden="true"
            viewBox="0 0 1440 40"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 right-0 w-full h-3.5 opacity-20 fill-white pointer-events-none"
          >
            <path d="M0,20 C360,40 1080,0 1440,22 L1440,40 L0,40 Z" />
          </svg>
        </section>

        {/* Clean 5-Tab Workspace Navigation Bar */}
        <div
          role="tablist"
          aria-label="Project workspace sections"
          className="flex gap-1.5 overflow-x-auto p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm shadow-sm"
        >
          {WORKSPACE_TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const tourStep = STUDENT_WORKSPACE_TOUR_STEPS.find((s) => s.id === id);
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-tour-id={`tour-ws-${id}`}
                title={tourStep?.description}
                onClick={() => switchTab(id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap active:scale-[0.98] transition-all duration-200 cursor-pointer ${
                  active
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700 dark:hover:text-teal-300"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
                {id === "feed" && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {contributions.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {workspaceError && (
          <div
            role="alert"
            className="p-3.5 text-xs rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
          >
            {workspaceError}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {user.role === "teacher" && (
              <div className="rounded-2xl border border-teal-500/25 bg-teal-50/70 dark:bg-teal-950/30 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 shadow-xs">
                <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Faculty Review Mode:</strong> You are linked as an
                  authorized mentor (not counted as a student member). Warnings
                  and analytics support discussion only—never automatic grades.
                </span>
              </div>
            )}

            <RedZoneBanner alerts={analytics.redZones} />

            {/* Summary KPI Cards */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs">
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-medium">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
                    <Layers className="w-3.5 h-3.5" />
                  </span>
                  <span>Recorded Evidence</span>
                </div>
                <div className="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {analytics.totalContributions}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-medium">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <span>Invisible Work</span>
                </div>
                <div className="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {analytics.totalInvisibleWork}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-medium">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                  <span>Peer Confirmations</span>
                </div>
                <div className="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {analytics.totalConfirmed}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-medium">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400">
                    <Flag className="w-3.5 h-3.5" />
                  </span>
                  <span>Peer Flags</span>
                </div>
                <div className="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {analytics.totalFlagged}
                </div>
              </div>
            </section>

            {/* Contribution Distribution by Domain */}
            <ContributionBreakdownChart
              domains={project.domains}
              members={members}
              contributions={contributions}
            />

            {/* Weekly Consistency Timeline */}
            <ConsistencyTimeline
              projectTimeline={analytics.projectWeeklyTimeline}
              members={analytics.members}
            />
          </div>
        )}

        {/* TAB 2: LOG EVIDENCE (Dedicated Standalone Tab) */}
        {activeTab === "log" && (
          <div>
            {user.role === "student" ? (
              <ContributionForm
                projectId={project.id}
                currentUserId={user.id}
                domains={project.domains}
                members={members}
                onCreated={() => void reloadWorkspace()}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-8 text-center space-y-3 shadow-sm">
                <Info className="w-7 h-7 mx-auto text-teal-600 dark:text-teal-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Student Evidence Submission Only
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Faculty mentors review evidence trails rather than logging
                  deliverables. Switch to{" "}
                  <strong>Project Evidence Feed</strong> to inspect and filter
                  student contributions.
                </p>
                <button
                  type="button"
                  onClick={() => switchTab("feed")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-teal-600 text-white hover:bg-teal-500 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  Open Project Evidence Feed →
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PROJECT EVIDENCE FEED (Dedicated Standalone Tab) */}
        {activeTab === "feed" && (
          <ActivityFeed
            projectId={project.id}
            contributions={contributions}
            domains={project.domains}
            currentUserId={user.id}
            viewerRole={user.role}
            onReviewUpdated={handleReviewUpdated}
          />
        )}

        {/* TAB 4: PROJECT DNA */}
        {activeTab === "dna" && (
          <ProjectDnaPanel
            project={project}
            members={members}
            contributions={contributions}
            currentUserName={user.name}
          />
        )}

        {/* TAB 5: AI VIVA */}
        {activeTab === "viva" && (
          <VivaPanel
            projectId={project.id}
            viewerRole={user.role}
            contributions={contributions}
          />
        )}

        {/* TAB 5: TEAM & SETTINGS */}
        {activeTab === "team" && (
          <div className="space-y-5">
            {user.role === "student" && currentMember && (
              <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-3 shadow-sm transition-all duration-200">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  My Assigned Domains
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Toggle your primary focus areas (validated against this
                  project&apos;s active domain list).
                </p>
                <div className="flex flex-wrap gap-2">
                  {project.domains.map((domain) => {
                    const active = currentMember.domains.includes(domain);
                    return (
                      <button
                        key={domain}
                        type="button"
                        disabled={savingDomains}
                        onClick={() => void toggleMyDomain(domain)}
                        className={`px-3.5 py-1.5 rounded-full border text-xs font-medium active:scale-[0.98] transition-all duration-200 cursor-pointer ${
                          active
                            ? "bg-teal-600 text-white border-teal-600 shadow-xs"
                            : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-teal-400/60 hover:bg-teal-50 dark:hover:bg-teal-950/40"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {domain}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Student Roster & Faculty Mentors */}
            <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-4 shadow-sm transition-all duration-200">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Team Roster ({members.length} students)
              </h2>
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                {members.map((m) => (
                  <div
                    key={m.userId}
                    className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-teal-50/40 dark:hover:bg-teal-950/20 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {m.userName}
                        </span>
                        <span
                          className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                            m.memberRole === "leader"
                              ? "border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-300"
                              : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {m.memberRole === "leader" ? "Team Leader" : "Member"}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        Domains: {m.domains.join(", ") || "All"}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      Joined {m.joinedAt.slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>

              {teachers.length > 0 && (
                <div className="pt-2 space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    Authorized Faculty Mentors
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {teachers.map((t) => (
                      <div
                        key={t.teacherId}
                        className="px-3.5 py-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 text-xs"
                      >
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {t.teacherName}
                        </span>
                        <span className="ml-2 font-mono text-[10px] text-teal-700 dark:text-teal-300">
                          {t.isMentor ? "MENTOR" : "REVIEWER"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Managed Invitation Codes */}
            {canManageCodes && (
              <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-4 shadow-sm transition-all duration-200">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold flex items-center gap-1.5 text-slate-900 dark:text-slate-100">
                      <KeyRound className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      Invitation Code Management
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Rotate or revoke student and faculty codes. Rotating
                      revokes prior active codes for that role.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyCodeRole === "student"}
                      onClick={() => void rotateCode("student")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-teal-500/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Rotate Student Code
                    </button>
                    <button
                      type="button"
                      disabled={busyCodeRole === "teacher"}
                      onClick={() => void rotateCode("teacher")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-300 text-xs font-medium hover:bg-teal-600 hover:text-white active:scale-[0.98] transition-all duration-200 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Rotate Faculty Code
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200/80 dark:border-slate-800 font-mono text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/50">
                        <th className="py-2.5 px-3.5">Code</th>
                        <th className="py-2.5 px-3.5">Role</th>
                        <th className="py-2.5 px-3.5">Uses</th>
                        <th className="py-2.5 px-3.5">Expires</th>
                        <th className="py-2.5 px-3.5">Status</th>
                        <th className="py-2.5 px-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                      {inviteCodes.map((c) => {
                        const isRevoked = Boolean(c.revokedAt);
                        const isExpired =
                          !isRevoked &&
                          Boolean(
                            c.expiresAt &&
                              c.expiresAt <= new Date().toISOString()
                          );
                        return (
                          <tr
                            key={c.id}
                            className="hover:bg-teal-50/30 dark:hover:bg-teal-950/20 transition-colors"
                          >
                            <td className="py-2.5 px-3.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                              {c.code}
                            </td>
                            <td className="py-2.5 px-3.5 uppercase font-mono">
                              {c.role === "teacher" ? "Faculty" : "Student"}
                            </td>
                            <td className="py-2.5 px-3.5 font-mono">
                              {c.useCount}
                              {c.maxUses !== null ? `/${c.maxUses}` : ""}
                            </td>
                            <td className="py-2.5 px-3.5 font-mono text-slate-500 dark:text-slate-400">
                              {c.expiresAt ? c.expiresAt.slice(0, 10) : "Never"}
                            </td>
                            <td className="py-2.5 px-3.5 font-mono">
                              {isRevoked ? (
                                <span className="text-rose-600 dark:text-rose-400">
                                  Revoked
                                </span>
                              ) : isExpired ? (
                                <span className="text-amber-600 dark:text-amber-400">
                                  Expired
                                </span>
                              ) : (
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  Active
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3.5 text-right">
                              {!isRevoked && (
                                <button
                                  type="button"
                                  onClick={() => void revokeCode(c.id)}
                                  className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Revoke
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {user.role === "student" && (
        <GuidedTour
          title="Student Workspace Tour"
          storageKey="groupproof_student_workspace_tour_seen_v1"
          steps={STUDENT_WORKSPACE_TOUR_STEPS}
          preferredPlacement="below"
        />
      )}
    </div>
  );
}
