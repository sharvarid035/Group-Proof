"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  GitFork,
  HeartPulse,
  Info,
  KeyRound,
  Layers,
  LayoutDashboard,
  ListChecks,
  MessageSquareMore,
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
import { RedZoneBanner } from "@/components/RedZoneBanner";
import { ContributionBreakdownChart } from "@/components/contributions/ContributionBreakdownChart";
import { ConsistencyTimeline } from "@/components/ConsistencyTimeline";
import { ContributionForm } from "@/components/ContributionForm";
import { ActivityFeed } from "@/components/ActivityFeed";
import { VivaPanel } from "@/components/VivaPanel";

export type WorkspaceTab =
  | "overview"
  | "contributions"
  | "tasks"
  | "dna"
  | "viva"
  | "health"
  | "team";

const WORKSPACE_TABS: {
  id: WorkspaceTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "contributions", label: "Contributions", icon: Layers },
  { id: "tasks", label: "Tasks & Milestones", icon: ListChecks },
  { id: "dna", label: "Project DNA", icon: GitFork },
  { id: "viva", label: "AI Viva", icon: MessageSquareMore },
  { id: "health", label: "Team Health", icon: HeartPulse },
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
  const tabParam = (searchParams.get("tab") ?? initialTab ?? "overview") as WorkspaceTab;
  const activeTab: WorkspaceTab = WORKSPACE_TABS.some((t) => t.id === tabParam)
    ? tabParam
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
    try {
      const res = await fetch(`/api/projects/${project.id}`);
      if (!res.ok) {
        setWorkspaceError("Unable to refresh workspace data.");
        return;
      }
      const data = (await res.json()) as {
        project: SafeProjectPayload;
        members: ProjectMember[];
        teachers: TeacherProjectLink[];
        contributions: Contribution[];
        analytics: ProjectAnalytics;
      };
      setProject(data.project);
      setMembers(data.members);
      setTeachers(data.teachers);
      setContributions(data.contributions);
      setAnalytics(data.analytics);
    } catch {
      setWorkspaceError("Network error while refreshing workspace.");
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
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setWorkspaceError(data.error ?? "Unable to rotate invitation code.");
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
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={user.role === "teacher" ? "/teacher" : "/student"}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4b5f5a] dark:text-[#98aca7] hover:text-[#0f766e] dark:hover:text-teal-400"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              Back to{" "}
              {user.role === "teacher" ? "Faculty Dashboard" : "Student Dashboard"}
            </span>
          </Link>
          <span className="text-[11px] font-mono text-[#4b5f5a] dark:text-[#98aca7]">
            {user.role === "teacher"
              ? "Authorized Faculty Mentor"
              : memberRole === "leader"
              ? "Team Leader"
              : "Team Member"}
          </span>
        </div>

        {/* Project Header */}
        <section className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                  {project.name}
                </h1>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-sm border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f]">
                  {members.length}/{project.teamSize} Students
                </span>
              </div>
              <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] leading-relaxed">
                {project.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyCode(project.studentInviteCode)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] hover:border-blue-600/50 dark:hover:border-blue-400/50 hover:bg-[#eff2f0] dark:hover:bg-[#192422] active:scale-[0.98] transition-all duration-200 cursor-pointer"
                title="Copy Student Invite Code"
              >
                <span className="text-[#4b5f5a] dark:text-[#98aca7]">Student:</span>
                <span className="font-mono font-semibold">
                  {project.studentInviteCode}
                </span>
                {copiedCode === project.studentInviteCode ? (
                  <Check className="w-3.5 h-3.5 text-teal-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#4b5f5a]" />
                )}
              </button>

              {canManageCodes && project.teacherShareCode && (
                <button
                  type="button"
                  onClick={() => copyCode(project.teacherShareCode!)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-md border border-[#0f766e]/40 bg-[#0f766e]/5 hover:border-[#0f766e] hover:bg-[#0f766e]/10 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                  title="Copy Teacher Share Code"
                >
                  <span className="text-[#0f766e] dark:text-teal-400">Faculty:</span>
                  <span className="font-mono font-semibold">
                    {project.teacherShareCode}
                  </span>
                  {copiedCode === project.teacherShareCode ? (
                    <Check className="w-3.5 h-3.5 text-teal-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#0f766e]" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Tabbed Workspace Navigation */}
          <div
            role="tablist"
            aria-label="Project workspace sections"
            className="flex gap-1 overflow-x-auto pt-3 border-t border-[#d5dcd8] dark:border-[#253330]"
          >
            {WORKSPACE_TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap active:scale-[0.98] transition-all duration-200 cursor-pointer ${
                    active
                      ? "bg-[#0f766e] text-white shadow-xs"
                      : "text-[#4b5f5a] dark:text-[#98aca7] hover:bg-[#eff2f0] dark:hover:bg-[#192422] hover:text-[#102420] dark:hover:text-[#eef3f1]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                  {id === "health" && analytics.redZones.length > 0 && (
                    <span
                      className={`text-[10px] font-mono px-1 rounded-sm ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      {analytics.redZones.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {workspaceError && (
          <div
            role="alert"
            className="p-3 text-xs rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          >
            {workspaceError}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-5">
            {user.role === "teacher" && (
              <div className="rounded-md border border-[#0f766e]/30 bg-[#0f766e]/5 px-4 py-2.5 flex items-start gap-2.5 text-xs">
                <Info className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Faculty Review Mode:</strong> You are linked as an
                  authorized mentor (not counted as a student member). Warnings
                  and analytics support discussion only—never automatic grades.
                </span>
              </div>
            )}

            <RedZoneBanner alerts={analytics.redZones} />

            {/* Real KPI Strip */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-3.5">
                <div className="flex items-center gap-1.5 text-[#4b5f5a] dark:text-[#98aca7]">
                  <Layers className="w-3.5 h-3.5" /> Recorded Evidence
                </div>
                <div className="text-xl font-mono font-semibold mt-1">
                  {analytics.totalContributions}
                </div>
              </div>
              <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-3.5">
                <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <Sparkles className="w-3.5 h-3.5" /> Invisible Work
                </div>
                <div className="text-xl font-mono font-semibold mt-1">
                  {analytics.totalInvisibleWork}
                </div>
              </div>
              <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-3.5">
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Peer Confirmations
                </div>
                <div className="text-xl font-mono font-semibold mt-1">
                  {analytics.totalConfirmed}
                </div>
              </div>
              <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-3.5">
                <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                  <Flag className="w-3.5 h-3.5" /> Peer Flags
                </div>
                <div className="text-xl font-mono font-semibold mt-1">
                  {analytics.totalFlagged}
                </div>
              </div>
            </section>

            {/* Redesigned Stacked Horizontal Contribution Graph */}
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

        {/* TAB 2: CONTRIBUTIONS */}
        {activeTab === "contributions" && (
          <div className="space-y-5">
            {user.role === "student" && (
              <ContributionForm
                projectId={project.id}
                currentUserId={user.id}
                domains={project.domains}
                members={members}
                onCreated={() => void reloadWorkspace()}
              />
            )}
            <ActivityFeed
              projectId={project.id}
              contributions={contributions}
              domains={project.domains}
              currentUserId={user.id}
              viewerRole={user.role}
              onReviewUpdated={handleReviewUpdated}
            />
          </div>
        )}

        {/* TAB 3: TASKS & MILESTONES (Planned — Dev 2) */}
        {activeTab === "tasks" && (
          <div className="rounded-md border border-dashed border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-10 text-center space-y-2.5">
            <ListChecks className="w-7 h-7 mx-auto text-[#0f766e] dark:text-teal-400" />
            <h2 className="text-base font-semibold">
              Tasks & Milestones — Planned Module
            </h2>
            <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] max-w-lg mx-auto">
              Reserved for <strong>Developer 2 (Project DNA)</strong>. Contracts
              are defined in <code className="font-mono">src/types/dna.ts</code>{" "}
              (migration range <code className="font-mono">200–299</code>). No
              placeholder counts or mock tasks are shown.
            </p>
          </div>
        )}

        {/* TAB 4: PROJECT DNA (Planned — Dev 2) */}
        {activeTab === "dna" && (
          <div className="rounded-md border border-dashed border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-10 text-center space-y-2.5">
            <GitFork className="w-7 h-7 mx-auto text-[#0f766e] dark:text-teal-400" />
            <h2 className="text-base font-semibold">
              Project DNA Dependency Graph — Planned Module
            </h2>
            <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] max-w-lg mx-auto">
              Kept separate from the contribution distribution chart. Reserved
              for <strong>Developer 2</strong> to build the interactive graph
              connecting students, contributions, tasks, and downstream impact.
              Shared types live in{" "}
              <code className="font-mono">src/types/dna.ts</code>.
            </p>
          </div>
        )}

        {/* TAB 5: AI VIVA (Dedicated On-Demand Tab) */}
        {activeTab === "viva" && (
          <VivaPanel
            projectId={project.id}
            viewerRole={user.role}
            contributions={contributions}
          />
        )}

        {/* TAB 6: TEAM HEALTH */}
        {activeTab === "health" && (
          <div className="space-y-5">
            <RedZoneBanner alerts={analytics.redZones} />
            <ConsistencyTimeline
              projectTimeline={analytics.projectWeeklyTimeline}
              members={analytics.members}
            />
            <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 text-xs space-y-2">
              <h3 className="text-sm font-semibold">
                Context-Aware Red Zone Notes (Planned — Developer 4)
              </h3>
              <p className="text-[#4b5f5a] dark:text-[#98aca7]">
                Current rules flag &gt;60% single-member authored concentration,
                14+ days of project silence, and member drop-offs after 2+ prior
                entries. Configurable thresholds, approved absences, and faculty
                intervention records are allocated to{" "}
                <strong>Developer 4</strong> (types in{" "}
                <code className="font-mono">src/types/assessment.ts</code>,
                migration range <code className="font-mono">400–499</code>).
              </p>
            </div>
          </div>
        )}

        {/* TAB 7: TEAM & SETTINGS */}
        {activeTab === "team" && (
          <div className="space-y-5">
            {/* Student Self Domain Toggle */}
            {user.role === "student" && currentMember && (
              <section className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 space-y-3">
                <h2 className="text-sm font-semibold">My Assigned Domains</h2>
                <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7]">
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
                        className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? "bg-[#0f766e] text-white border-[#0f766e]"
                            : "border-[#d5dcd8] dark:border-[#253330] hover:border-[#0f766e]"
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
            <section className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 space-y-4">
              <h2 className="text-sm font-semibold">
                Team Roster ({members.length} students)
              </h2>
              <div className="divide-y divide-[#d5dcd8] dark:divide-[#253330] rounded-md border border-[#d5dcd8] dark:border-[#253330]">
                {members.map((m) => (
                  <div
                    key={m.userId}
                    className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{m.userName}</span>
                        <span
                          className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-sm border ${
                            m.memberRole === "leader"
                              ? "border-[#0f766e]/40 bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-300"
                              : "border-[#d5dcd8] dark:border-[#253330] text-[#4b5f5a] dark:text-[#98aca7]"
                          }`}
                        >
                          {m.memberRole === "leader" ? "Team Leader" : "Member"}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                        Domains: {m.domains.join(", ") || "All"}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                      Joined {m.joinedAt.slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>

              {teachers.length > 0 && (
                <div className="pt-2 space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4b5f5a] dark:text-[#98aca7] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0f766e]" />
                    Authorized Faculty Mentors
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {teachers.map((t) => (
                      <div
                        key={t.teacherId}
                        className="px-3 py-1.5 rounded-md border border-[#0f766e]/30 bg-[#0f766e]/5 text-xs"
                      >
                        <span className="font-medium">{t.teacherName}</span>
                        <span className="ml-2 font-mono text-[10px] text-[#0f766e] dark:text-teal-300">
                          {t.isMentor ? "MENTOR" : "REVIEWER"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Managed Invitation Codes (Leader & Faculty Only) */}
            {canManageCodes && (
              <section className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-[#0f766e]" />
                      Invitation Code Management
                    </h2>
                    <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7]">
                      Rotate or revoke student and faculty codes. Rotating
                      revokes prior active codes for that role.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyCodeRole === "student"}
                      onClick={() => void rotateCode("student")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] text-xs font-medium hover:border-[#0f766e] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Rotate Student Code
                    </button>
                    <button
                      type="button"
                      disabled={busyCodeRole === "teacher"}
                      onClick={() => void rotateCode("teacher")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#0f766e]/40 bg-[#0f766e]/5 text-[#0f766e] dark:text-teal-300 text-xs font-medium cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Rotate Faculty Code
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-md border border-[#d5dcd8] dark:border-[#253330]">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#d5dcd8] dark:border-[#253330] font-mono text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                        <th className="py-2 px-3">Code</th>
                        <th className="py-2 px-3">Role</th>
                        <th className="py-2 px-3">Uses</th>
                        <th className="py-2 px-3">Expires</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d5dcd8] dark:divide-[#253330]">
                      {inviteCodes.map((c) => {
                        const isRevoked = Boolean(c.revokedAt);
                        const isExpired =
                          !isRevoked &&
                          Boolean(c.expiresAt && c.expiresAt <= new Date().toISOString());
                        return (
                          <tr key={c.id}>
                            <td className="py-2 px-3 font-mono font-semibold">
                              {c.code}
                            </td>
                            <td className="py-2 px-3 uppercase font-mono">
                              {c.role === "teacher" ? "Faculty" : "Student"}
                            </td>
                            <td className="py-2 px-3 font-mono">
                              {c.useCount}
                              {c.maxUses !== null ? `/${c.maxUses}` : ""}
                            </td>
                            <td className="py-2 px-3 font-mono text-[#4b5f5a] dark:text-[#98aca7]">
                              {c.expiresAt ? c.expiresAt.slice(0, 10) : "Never"}
                            </td>
                            <td className="py-2 px-3 font-mono">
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
                            <td className="py-2 px-3 text-right">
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
    </div>
  );
}
