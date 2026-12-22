"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  FolderKanban,
  FolderPlus,
  GitFork,
  GraduationCap,
  KeyRound,
  Layers,
  Users,
} from "lucide-react";
import type {
  Contribution,
  ProjectMember,
  ProjectMemberRole,
  RedZoneAlert,
  SafeProjectPayload,
  User,
} from "@/types/domain";
import { Navbar } from "./Navbar";
import { CreateProjectWizard } from "./CreateProjectWizard";
import { InternalBackdrop } from "./InternalBackdrop";
import { ProjectDnaPanel } from "./dna/ProjectDnaPanel";

export type ProjectSummary = SafeProjectPayload & {
  memberCount: number;
  contributionCount: number;
  memberRole?: ProjectMemberRole | null;
  redZoneCount: number;
  redZones: RedZoneAlert[];
  members?: ProjectMember[];
  contributions?: Contribution[];
};

interface StudentHubClientProps {
  user: User;
  initialProjects: ProjectSummary[];
}

export function StudentHubClient({
  user,
  initialProjects,
}: StudentHubClientProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectSummary[]>(initialProjects);
  const [activeTab, setActiveTab] = useState<"projects" | "dna">("projects");
  const defaultShowcase =
    initialProjects.find((p) => p.id === "prj_demo_campus_showcase") ??
    initialProjects[0];
  const [selectedDnaProjectId, setSelectedDnaProjectId] = useState<string>(
    defaultShowcase?.id ?? ""
  );
  const [wizardOpen, setWizardOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);

  const refreshProjects = async () => {
    const res = await fetch("/api/projects");
    if (res.ok) {
      const data = (await res.json()) as { projects: ProjectSummary[] };
      setProjects(data.projects);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoining(true);
    setJoinError(null);
    setJoinSuccess(null);
    try {
      const res = await fetch("/api/projects/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: inviteCode }),
      });
      const data = (await res.json()) as {
        project?: { id: string; name: string };
        error?: string;
      };
      if (!res.ok || !data.project) {
        setJoinError(data.error ?? "Unable to join project.");
        return;
      }
      setJoinSuccess(`Joined "${data.project.name}". Opening workspace...`);
      setInviteCode("");
      await refreshProjects();
      router.push(`/projects/${data.project.id}`);
    } catch {
      setJoinError("Network error while joining project.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="relative isolate min-h-screen flex flex-col">
      <InternalBackdrop />
      <Navbar user={user} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
        {/* Gradient Hero Header Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 text-white p-6 sm:p-8 shadow-lg shadow-teal-900/10">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider bg-white/15 backdrop-blur-sm border border-white/25 text-white">
                <GraduationCap className="w-3.5 h-3.5" />
                Student Hub
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Welcome back, {user.name}
              </h1>
              <p className="text-xs sm:text-sm text-teal-50/90 max-w-2xl">
                Manage your group projects, log multi-domain &amp; invisible
                work, or join a teammate&apos;s project with a{" "}
                <span className="font-mono font-semibold">GP-</span> invite
                code.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-white text-teal-800 hover:bg-teal-50 shadow-sm hover:shadow-md active:scale-[0.98] transition-all duration-200 cursor-pointer shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Create New Project</span>
            </button>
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

        {/* Student Hub Navigation Tabs (matching Teacher Dashboard tabs) */}
        <div
          role="tablist"
          aria-label="Student dashboard sections"
          className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm shadow-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "projects"}
            onClick={() => setActiveTab("projects")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all duration-200 ${
              activeTab === "projects"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700 dark:hover:text-teal-300"
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>Projects ({projects.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "dna"}
            onClick={() => setActiveTab("dna")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all duration-200 ${
              activeTab === "dna"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700 dark:hover:text-teal-300"
            }`}
          >
            <GitFork className="w-3.5 h-3.5" />
            <span>Project DNA</span>
          </button>
        </div>

        {activeTab === "dna" ? (
          <section className="space-y-4">
            {projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                Join or create a project first to explore its Project DNA graph.
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Active Project:
                    </span>
                    {projects.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedDnaProjectId(p.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                          (selectedDnaProjectId || projects[0]?.id) === p.id
                            ? "bg-teal-600 text-white border-teal-600"
                            : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-400/60"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                  <Link
                    href={`/projects/${selectedDnaProjectId || projects[0]?.id}?tab=dna`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-500/40 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 hover:bg-teal-600 hover:text-white text-xs font-semibold transition-colors"
                  >
                    <span>Open Full Project View</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {(() => {
                  const activeProj =
                    projects.find((p) => p.id === selectedDnaProjectId) ??
                    projects[0];
                  if (!activeProj) return null;
                  return (
                    <ProjectDnaPanel
                      project={activeProj}
                      members={activeProj.members ?? []}
                      contributions={activeProj.contributions ?? []}
                      currentUserName={user.name}
                    />
                  );
                })()}
              </>
            )}
          </section>
        ) : (
          <>
            {/* Join via Invite Code */}
            <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 shadow-sm hover:shadow-md transition-all duration-200">
          <form
            onSubmit={handleJoin}
            className="flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <label
              htmlFor="student-invite-code"
              className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
                <KeyRound className="w-4 h-4" />
              </span>
              <span>Join Project</span>
            </label>
            <input
              id="student-invite-code"
              type="text"
              required
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="Enter Student Invite Code (GP-...)"
              className="flex-1 px-3.5 py-2 text-sm font-mono uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all"
            />
            <button
              type="submit"
              disabled={joining}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-sm hover:shadow-md active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              {joining ? "Joining..." : "Join Team"}
            </button>
          </form>
          {joinError && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-2.5">
              {joinError}
            </p>
          )}
          {joinSuccess && (
            <p role="status" className="text-xs text-teal-700 dark:text-teal-300 mt-2.5">
              {joinSuccess}
            </p>
          )}
        </section>

        {/* Existing Projects List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Your Projects ({projects.length})
            </h2>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 p-12 text-center space-y-2 shadow-sm">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                You are not a member of any project yet.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create a new project or join a teammate&apos;s project with a{" "}
                <span className="font-mono font-semibold">GP-</span> invite code.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm hover:shadow-md transition-all duration-200"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 leading-snug">
                          {proj.name}
                        </h3>
                        {proj.memberRole && (
                          <span className="inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                            {proj.memberRole === "leader"
                              ? "Team Leader"
                              : "Member"}
                          </span>
                        )}
                      </div>
                      {proj.redZoneCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono font-semibold rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 shrink-0">
                          <AlertTriangle className="w-3 h-3" />
                          {proj.redZoneCount} alert
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 text-[10px] font-mono font-semibold rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                          Healthy
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {proj.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {proj.domains.map((d) => (
                        <span
                          key={d}
                          className="text-[11px] px-2.5 py-0.5 rounded-full border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        {proj.memberCount}/{proj.teamSize}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        {proj.contributionCount} logs
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        {proj.studentInviteCode}
                      </span>
                    </div>

                    <Link
                      href={`/projects/${proj.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-xs hover:shadow-md active:scale-[0.98] transition-all duration-200 cursor-pointer"
                    >
                      <span>Open Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
          </>
        )}
      </main>

      <CreateProjectWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onCreated={() => void refreshProjects()}
      />
    </div>
  );
}
