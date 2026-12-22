"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileSearch,
  FolderKanban,
  HeartPulse,
  KeyRound,
  LayoutDashboard,
  Link2,
  MessageSquareMore,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Unlink,
  Users,
} from "lucide-react";
import type {
  AcademicClassSummary,
  RedZoneAlert,
  User,
} from "@/types/domain";
import { Navbar } from "./Navbar";
import { InternalBackdrop } from "./InternalBackdrop";
import { GuidedTour, type GuidedTourStep } from "./GuidedTour";

export interface TeacherRecentActivityItem {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  authorName: string;
  domain: string;
  isInvisibleWork: boolean;
  flaggedCount: number;
  confirmedCount: number;
  createdAt: string;
}

export interface TeacherPendingEvidenceItem {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  authorName: string;
  domain: string;
  reason: "flagged" | "unconfirmed";
  flagNote?: string | null;
  createdAt: string;
}

export interface TeacherProjectSummary {
  id: string;
  name: string;
  description: string;
  teamSize: number;
  domains: string[];
  teacherShareCode: string;
  memberCount: number;
  memberIds: string[];
  contributionCount: number;
  invisibleWorkCount: number;
  flaggedCount: number;
  pendingReviewCount: number;
  redZones: RedZoneAlert[];
  memberSummary: {
    userId: string;
    userName: string;
    authoredCount: number;
    coContributedCount: number;
    sharePercentage: number;
    weightedSharePercentage: number;
  }[];
}

type TeacherNavSection =
  | "overview"
  | "classes"
  | "projects"
  | "evidence"
  | "viva"
  | "health"
  | "assessment"
  | "settings";

const NAV_ITEMS: {
  id: TeacherNavSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "classes", label: "Classes", icon: Building2 },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "evidence", label: "Evidence Review", icon: FileSearch },
  { id: "viva", label: "AI Viva", icon: MessageSquareMore },
  { id: "health", label: "Team Health", icon: HeartPulse },
  { id: "assessment", label: "Assessment", icon: ClipboardCheck },
  { id: "settings", label: "Settings", icon: Settings },
];

const FACULTY_TOUR_STEPS: readonly GuidedTourStep[] = [
  {
    id: "overview",
    targetId: "tour-faculty-overview",
    title: "Overview",
    description:
      "Monitor class-scoped project totals, active students, pending peer reviews, and Red Zone imbalance alerts at a glance.",
  },
  {
    id: "classes",
    targetId: "tour-faculty-classes",
    title: "Classes",
    description:
      "Create and filter academic cohorts by department, semester, division, batch, and course without duplicating student rows.",
  },
  {
    id: "projects",
    targetId: "tour-faculty-projects",
    title: "Projects",
    description:
      "Search student teams, filter by health or attention signals, or link new teams via their TCH- faculty share code.",
  },
  {
    id: "evidence",
    targetId: "tour-faculty-evidence",
    title: "Evidence Review",
    description:
      "Review peer-flagged entries (including confidential notes) and unconfirmed submissions before inspecting them in context.",
  },
  {
    id: "viva",
    targetId: "tour-faculty-viva",
    title: "AI Viva",
    description:
      "Open any project workspace to generate evidence-grounded faculty audit prompts on demand—zero AI calls happen automatically here.",
  },
  {
    id: "health",
    targetId: "tour-faculty-health",
    title: "Team Health",
    description:
      "Inspect workload overload (>60%), 2-week inactivity, and drop-off alerts across teams as discussion aids.",
  },
  {
    id: "assessment",
    targetId: "tour-faculty-assessment",
    title: "Assessment",
    description:
      "Jump directly to any team's verified proofs, domain breakdown, and Project DNA to guide external grading decisions.",
  },
  {
    id: "settings",
    targetId: "tour-faculty-settings",
    title: "Settings",
    description:
      "View your faculty identity, enrolled credential status, and role permissions.",
  },
];

interface TeacherDashboardClientProps {
  user: User;
  initialProjects: TeacherProjectSummary[];
  initialClasses: AcademicClassSummary[];
  totalUniqueStudents: number;
  recentActivity: TeacherRecentActivityItem[];
  pendingReviews: TeacherPendingEvidenceItem[];
}

function formatDate(iso: string): string {
  return iso.slice(0, 10);
}

/**
 * Reorganized Faculty Monitoring Dashboard with Academic Class Management.
 * Default Overview deliberately contains ZERO auto-displayed viva questions,
 * ZERO AI question previews, ZERO generic AI suggestions, and makes ZERO LLM calls.
 */
export function TeacherDashboardClient({
  user,
  initialProjects,
  initialClasses,
  totalUniqueStudents,
  recentActivity,
  pendingReviews,
}: TeacherDashboardClientProps) {
  const router = useRouter();
  const [section, setSection] = useState<TeacherNavSection>("overview");
  const [classes, setClasses] = useState<AcademicClassSummary[]>(initialClasses);
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "attention" | "healthy">("all");
  const [shareCode, setShareCode] = useState("");
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create class form state
  const [department, setDepartment] = useState("");
  const [academicYear, setAcademicYear] = useState("2026-27");
  const [semester, setSemester] = useState("5");
  const [division, setDivision] = useState("A");
  const [batch, setBatch] = useState("");
  const [course, setCourse] = useState("");
  const [creatingClass, setCreatingClass] = useState(false);
  const [classError, setClassError] = useState<string | null>(null);
  const [classSuccess, setClassSuccess] = useState<string | null>(null);
  const [assigningKey, setAssigningKey] = useState<string | null>(null);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId]
  );

  const classScopedProjects = useMemo(() => {
    if (!selectedClass) return initialProjects;
    const allowed = new Set(selectedClass.projectIds);
    return initialProjects.filter((p) => allowed.has(p.id));
  }, [initialProjects, selectedClass]);

  const scopedProjectIds = useMemo(
    () => new Set(classScopedProjects.map((p) => p.id)),
    [classScopedProjects]
  );

  const scopedStudentCount = useMemo(() => {
    if (!selectedClass) return totalUniqueStudents;
    const ids = new Set<string>();
    for (const p of classScopedProjects) {
      for (const uid of p.memberIds) ids.add(uid);
    }
    return ids.size;
  }, [selectedClass, totalUniqueStudents, classScopedProjects]);

  const scopedPendingReviews = useMemo(
    () => pendingReviews.filter((r) => scopedProjectIds.has(r.projectId)),
    [pendingReviews, scopedProjectIds]
  );

  const scopedRecentActivity = useMemo(
    () =>
      recentActivity
        .filter((a) => scopedProjectIds.has(a.projectId))
        .slice(0, 8),
    [recentActivity, scopedProjectIds]
  );

  const projectsNeedingAttention = classScopedProjects.filter(
    (p) => p.redZones.length > 0 || p.flaggedCount > 0
  ).length;

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classScopedProjects.filter((proj) => {
      const needsAttention = proj.redZones.length > 0 || proj.flaggedCount > 0;
      if (statusFilter === "attention" && !needsAttention) return false;
      if (statusFilter === "healthy" && needsAttention) return false;
      if (!q) return true;
      return (
        proj.name.toLowerCase().includes(q) ||
        proj.description.toLowerCase().includes(q) ||
        proj.domains.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [classScopedProjects, searchQuery, statusFilter]);

  const allAlerts = useMemo(
    () =>
      classScopedProjects.flatMap((p) =>
        p.redZones.map((rz) => ({
          ...rz,
          projectId: p.id,
          projectName: p.name,
        }))
      ),
    [classScopedProjects]
  );

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinking(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/projects/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: shareCode }),
      });
      const data = (await res.json()) as {
        project?: { id: string; name: string };
        error?: string;
      };
      if (!res.ok || !data.project) {
        setError(data.error ?? "Unable to link project.");
        return;
      }
      setSuccess(`Linked "${data.project.name}". Opening workspace...`);
      setShareCode("");
      router.push(`/projects/${data.project.id}`);
      router.refresh();
    } catch {
      setError("Network error while linking project.");
    } finally {
      setLinking(false);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingClass(true);
    setClassError(null);
    setClassSuccess(null);
    try {
      const res = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department,
          academicYear,
          semester,
          division,
          batch: batch || undefined,
          course,
        }),
      });
      const data = (await res.json()) as {
        academicClass?: AcademicClassSummary;
        error?: string;
      };
      if (!res.ok || !data.academicClass) {
        setClassError(data.error ?? "Unable to create academic class.");
        return;
      }
      setClasses((prev) => [data.academicClass!, ...prev]);
      setClassSuccess(`Created class "${data.academicClass.name}".`);
      setDepartment("");
      setBatch("");
      setCourse("");
    } catch {
      setClassError("Network error while creating class.");
    } finally {
      setCreatingClass(false);
    }
  };

  const toggleProjectInClass = async (
    classId: string,
    projectId: string,
    isLinked: boolean
  ) => {
    const key = `${classId}:${projectId}`;
    setAssigningKey(key);
    setClassError(null);
    try {
      const res = await fetch(`/api/classes/${classId}/projects`, {
        method: isLinked ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const data = (await res.json()) as {
        academicClass?: AcademicClassSummary | null;
        error?: string;
      };
      if (!res.ok || !data.academicClass) {
        setClassError(data.error ?? "Unable to update class project link.");
        return;
      }
      setClasses((prev) =>
        prev.map((c) => (c.id === classId ? data.academicClass! : c))
      );
    } catch {
      setClassError("Network error while updating class linkage.");
    } finally {
      setAssigningKey(null);
    }
  };

  const renderProjectSelectorState = (
    title: string,
    description: string,
    tab: string
  ) => (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-2 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>

      {classScopedProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          No projects match the current class selection. Link a project with a{" "}
          <span className="font-mono">TCH-</span> code or select All Classes.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {classScopedProjects.map((proj) => (
            <div
              key={proj.id}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 flex items-center justify-between gap-3 shadow-sm hover:shadow-md transition-all duration-200"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {proj.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  {proj.memberCount} students · {proj.contributionCount} logs
                </p>
              </div>
              <Link
                href={`/projects/${proj.id}?tab=${tab}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-xs hover:shadow-sm active:scale-[0.98] transition-all duration-200 shrink-0 cursor-pointer"
              >
                <span>Open</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="relative isolate min-h-screen flex flex-col">
      <InternalBackdrop />
      <Navbar user={user} />

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 xl:col-span-2 lg:sticky lg:top-20 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-2.5 shadow-sm">
          <p className="px-3 pt-1.5 pb-2 text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Faculty Workspace
          </p>
          <nav
            aria-label="Teacher dashboard sections"
            className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = section === id;
              const tourStep = FACULTY_TOUR_STEPS.find((s) => s.id === id);
              return (
                <button
                  key={id}
                  type="button"
                  data-tour-id={`tour-faculty-${id}`}
                  title={tourStep?.description}
                  onClick={() => setSection(id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap active:scale-[0.98] transition-all duration-200 cursor-pointer ${
                    active
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700 dark:hover:text-teal-300"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                  {id === "evidence" && scopedPendingReviews.length > 0 && (
                    <span
                      className={`ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {scopedPendingReviews.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 xl:col-span-10 space-y-6 min-w-0">
          {/* Gradient Header Banner + Class Selector */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 text-white p-6 shadow-lg shadow-teal-900/10">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/15 backdrop-blur-sm border border-white/25 text-white">
                  Faculty Monitoring Dashboard
                </span>
                <h1 className="text-2xl font-bold tracking-tight">
                  {user.name}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label
                  htmlFor="teacher-class-filter"
                  className="inline-flex items-center gap-1.5 text-teal-100"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Class:</span>
                </label>
                <select
                  id="teacher-class-filter"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 backdrop-blur-sm text-white text-xs max-w-[260px] focus:outline-none focus:ring-2 focus:ring-white/40 [&>option]:text-slate-900"
                >
                  <option value="all">
                    All Classes ({initialProjects.length} projects)
                  </option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.course} · {cls.department} {cls.division}
                      {cls.batch ? ` (${cls.batch})` : ""} ({cls.projectCount})
                    </option>
                  ))}
                </select>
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
          </div>

          {/* OVERVIEW SECTION — ZERO auto-displayed viva questions or AI suggestions */}
          {section === "overview" && (
            <div className="space-y-6">
              {/* Real KPI Summary */}
              <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
                      <FolderKanban className="w-3.5 h-3.5" />
                    </span>
                    <span>Monitored Projects</span>
                  </div>
                  <div className="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-2">
                    {classScopedProjects.length}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                      <Users className="w-3.5 h-3.5" />
                    </span>
                    <span>Students</span>
                  </div>
                  <div className="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-2">
                    {scopedStudentCount}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </span>
                    <span>Needs Attention</span>
                  </div>
                  <div
                    className={`text-2xl font-mono font-bold mt-2 ${
                      projectsNeedingAttention > 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {projectsNeedingAttention}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      <FileSearch className="w-3.5 h-3.5" />
                    </span>
                    <span>Pending Reviews</span>
                  </div>
                  <div className="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-2">
                    {scopedPendingReviews.length}
                  </div>
                </div>
              </section>

              {/* Link Project Form */}
              <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 shadow-sm hover:shadow-md transition-all duration-200">
                <form
                  onSubmit={handleAddProject}
                  className="flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <label
                    htmlFor="teacher-share-code"
                    className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0"
                  >
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
                      <KeyRound className="w-4 h-4" />
                    </span>
                    <span>Link Project Code</span>
                  </label>
                  <input
                    id="teacher-share-code"
                    type="text"
                    required
                    value={shareCode}
                    onChange={(e) => setShareCode(e.target.value.toUpperCase())}
                    placeholder="Enter TCH- share code"
                    className="flex-1 px-3.5 py-2 text-sm font-mono uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all"
                  />
                  <button
                    type="submit"
                    disabled={linking}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                  >
                    {linking ? "Linking..." : "Add Project"}
                  </button>
                </form>
                {error && (
                  <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-2">
                    {error}
                  </p>
                )}
                {success && (
                  <p role="status" className="text-xs text-teal-600 dark:text-teal-400 mt-2">
                    {success}
                  </p>
                )}
              </section>

              {/* Search & Filter + Project List */}
              <section className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <h2 className="text-sm font-semibold">
                    {selectedClass ? `${selectedClass.course} — Projects` : "Assigned Projects"}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#4b5f5a]" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search projects..."
                        aria-label="Search monitored projects"
                        className="pl-8 pr-3 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] text-xs"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(
                          e.target.value as "all" | "attention" | "healthy"
                        )
                      }
                      aria-label="Filter projects by status"
                      className="px-2.5 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] text-xs"
                    >
                      <option value="all">All Statuses</option>
                      <option value="attention">Needs Attention</option>
                      <option value="healthy">Healthy</option>
                    </select>
                  </div>
                </div>

                {filteredProjects.length === 0 ? (
                  <div className="rounded-md border border-dashed border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-10 text-center space-y-1">
                    <p className="text-sm font-medium">No matching projects</p>
                    <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7]">
                      Link a project with a <span className="font-mono">TCH-</span> code,
                      assign projects inside <strong>Classes</strong>, or clear filters.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredProjects.map((proj) => {
                      const needsAttention =
                        proj.redZones.length > 0 || proj.flaggedCount > 0;
                      return (
                        <div
                          key={proj.id}
                          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 space-y-3 shadow-sm hover:shadow-md transition-all duration-200"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold text-sm">{proj.name}</h3>
                                {needsAttention ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded-sm bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                                    <AlertTriangle className="w-3 h-3" />
                                    {proj.redZones.length} alert
                                    {proj.redZones.length === 1 ? "" : "s"}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                    Healthy
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] line-clamp-2">
                                {proj.description}
                              </p>
                            </div>

                            <Link
                              href={`/projects/${proj.id}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-xs hover:shadow-md active:scale-[0.98] transition-all duration-200 shrink-0 self-start cursor-pointer"
                            >
                              <span>Open Workspace</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 border-t border-[#d5dcd8] dark:border-[#253330] text-xs font-mono text-[#4b5f5a] dark:text-[#98aca7]">
                            <span>{proj.memberCount} students</span>
                            <span>{proj.contributionCount} logs</span>
                            <span>{proj.invisibleWorkCount} invisible work</span>
                            {proj.flaggedCount > 0 && (
                              <span className="text-rose-600 dark:text-rose-400">
                                {proj.flaggedCount} flagged
                              </span>
                            )}
                            <span className="ml-auto text-[11px]">
                              {proj.teacherShareCode}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Recent Meaningful Activity */}
              <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Recent Project Activity
                  </h2>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Latest recorded evidence
                  </span>
                </div>

                {scopedRecentActivity.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                    No recorded activity for the selected class scope yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                    {scopedRecentActivity.map((item) => (
                      <div
                        key={item.id}
                        className="py-2.5 px-2.5 -mx-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-teal-50/50 dark:hover:bg-teal-950/30 transition-colors"
                      >
                        <div className="min-w-0">
                          <Link
                            href={`/projects/${item.projectId}?tab=feed`}
                            className="font-semibold text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-400"
                          >
                            {item.title}
                          </Link>
                          <p className="text-[11px] text-[#4b5f5a] dark:text-[#98aca7] font-mono">
                            {item.authorName} · {item.projectName} · {item.domain}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-mono shrink-0">
                          {item.flaggedCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-sm bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                              Flagged
                            </span>
                          )}
                          <span className="text-[#4b5f5a] dark:text-[#98aca7]">
                            {formatDate(item.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* CLASSES MANAGEMENT SECTION */}
          {section === "classes" && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-4 shadow-sm">
                <div>
                  <h2 className="text-base font-semibold">
                    Create Academic Class
                  </h2>
                  <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7]">
                    Organize your monitored projects by department, year,
                    semester, division, batch, and course. Students never have
                    to duplicate or re-register existing projects.
                  </p>
                </div>

                <form
                  onSubmit={handleCreateClass}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
                >
                  <div>
                    <label htmlFor="cls-dept" className="block font-medium mb-1">
                      Department
                    </label>
                    <input
                      id="cls-dept"
                      type="text"
                      required
                      maxLength={80}
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g., CSE"
                      className="w-full px-3 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cls-course" className="block font-medium mb-1">
                      Subject / Project Course
                    </label>
                    <input
                      id="cls-course"
                      type="text"
                      required
                      maxLength={100}
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      placeholder="e.g., Software Engineering Lab"
                      className="w-full px-3 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cls-year" className="block font-medium mb-1">
                      Academic Year
                    </label>
                    <input
                      id="cls-year"
                      type="text"
                      required
                      maxLength={20}
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      placeholder="2026-27"
                      className="w-full px-3 py-1.5 font-mono rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cls-sem" className="block font-medium mb-1">
                      Semester
                    </label>
                    <input
                      id="cls-sem"
                      type="text"
                      required
                      maxLength={20}
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      placeholder="5"
                      className="w-full px-3 py-1.5 font-mono rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cls-div" className="block font-medium mb-1">
                      Class / Division
                    </label>
                    <input
                      id="cls-div"
                      type="text"
                      required
                      maxLength={30}
                      value={division}
                      onChange={(e) => setDivision(e.target.value)}
                      placeholder="A"
                      className="w-full px-3 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cls-batch" className="block font-medium mb-1">
                      Batch (optional)
                    </label>
                    <input
                      id="cls-batch"
                      type="text"
                      maxLength={30}
                      value={batch}
                      onChange={(e) => setBatch(e.target.value)}
                      placeholder="e.g., B1"
                      className="w-full px-3 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f]"
                    />
                  </div>

                  <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="text-xs">
                      {classError && (
                        <span role="alert" className="text-rose-600 dark:text-rose-400">
                          {classError}
                        </span>
                      )}
                      {classSuccess && (
                        <span role="status" className="text-teal-600 dark:text-teal-400">
                          {classSuccess}
                        </span>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={creatingClass}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0f766e] text-white font-semibold hover:bg-[#0b5d56] disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{creatingClass ? "Creating..." : "Create Class"}</span>
                    </button>
                  </div>
                </form>
              </div>

              {classes.length === 0 ? (
                <div className="rounded-md border border-dashed border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-8 text-center text-xs text-[#4b5f5a] dark:text-[#98aca7]">
                  No academic classes created yet. Create one above to group
                  your assigned projects.
                </div>
              ) : (
                <div className="space-y-4">
                  {classes.map((cls) => (
                    <div
                      key={cls.id}
                      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 space-y-3 shadow-sm hover:shadow-md transition-all duration-200"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold">{cls.name}</h3>
                          <p className="text-[11px] font-mono text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                            {cls.department} · {cls.academicYear} · Sem{" "}
                            {cls.semester} · Div {cls.division}
                            {cls.batch ? ` · Batch ${cls.batch}` : ""} ·{" "}
                            {cls.projectCount} projects · {cls.studentCount}{" "}
                            students
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClassId(cls.id);
                            setSection("overview");
                          }}
                          className="px-3 py-1.5 rounded-md border border-[#0f766e] text-[#0f766e] dark:text-teal-300 text-xs font-medium hover:bg-[#0f766e] hover:text-white cursor-pointer"
                        >
                          Filter Overview →
                        </button>
                      </div>

                      {initialProjects.length > 0 && (
                        <div className="pt-3 border-t border-[#d5dcd8] dark:border-[#253330] space-y-2">
                          <p className="text-[11px] font-mono uppercase text-[#4b5f5a] dark:text-[#98aca7]">
                            Associate Authorized Projects
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {initialProjects.map((proj) => {
                              const linked = cls.projectIds.includes(proj.id);
                              const busy =
                                assigningKey === `${cls.id}:${proj.id}`;
                              return (
                                <button
                                  key={proj.id}
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void toggleProjectInClass(
                                      cls.id,
                                      proj.id,
                                      linked
                                    )
                                  }
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ${
                                    linked
                                      ? "bg-[#0f766e] text-white border-[#0f766e]"
                                      : "border-[#d5dcd8] dark:border-[#253330] hover:border-[#0f766e]"
                                  }`}
                                >
                                  {linked ? (
                                    <Unlink className="w-3 h-3" />
                                  ) : (
                                    <Link2 className="w-3 h-3" />
                                  )}
                                  <span className="truncate max-w-[220px]">
                                    {proj.name}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROJECTS TAB */}
          {section === "projects" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm overflow-x-auto shadow-sm">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d5dcd8] dark:border-[#253330] font-mono text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                    <th className="py-2.5 px-4">Project</th>
                    <th className="py-2.5 px-3">Students</th>
                    <th className="py-2.5 px-3">Logs</th>
                    <th className="py-2.5 px-3">Alerts</th>
                    <th className="py-2.5 px-3">Share Code</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d5dcd8] dark:divide-[#253330]">
                  {classScopedProjects.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-[#4b5f5a] dark:text-[#98aca7]"
                      >
                        No projects match the current class scope.
                      </td>
                    </tr>
                  ) : (
                    classScopedProjects.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-medium">{p.name}</td>
                        <td className="py-3 px-3 font-mono">{p.memberCount}</td>
                        <td className="py-3 px-3 font-mono">{p.contributionCount}</td>
                        <td className="py-3 px-3 font-mono">
                          {p.redZones.length > 0 ? (
                            <span className="text-rose-600 dark:text-rose-400">
                              {p.redZones.length} active
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Normal
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono">{p.teacherShareCode}</td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            href={`/projects/${p.id}`}
                            className="text-[#0f766e] dark:text-teal-400 font-semibold hover:underline"
                          >
                            Open →
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* EVIDENCE REVIEW TAB */}
          {section === "evidence" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-4 shadow-sm">
              <div>
                <h2 className="text-base font-semibold">Pending Evidence Review</h2>
                <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7]">
                  Entries flagged by peers (including confidential notes) or not
                  yet confirmed by teammates.
                </p>
              </div>
              {scopedPendingReviews.length === 0 ? (
                <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] py-6 text-center">
                  All recorded entries currently have peer confirmation with zero active flags.
                </p>
              ) : (
                <div className="divide-y divide-[#d5dcd8] dark:divide-[#253330] rounded-md border border-[#d5dcd8] dark:border-[#253330]">
                  {scopedPendingReviews.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{item.title}</span>
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-sm border ${
                              item.reason === "flagged"
                                ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30"
                                : "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30"
                            }`}
                          >
                            {item.reason === "flagged" ? "Peer Flagged" : "Unconfirmed"}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[#4b5f5a] dark:text-[#98aca7]">
                          {item.authorName} · {item.projectName} · {item.domain} ·{" "}
                          {formatDate(item.createdAt)}
                        </p>
                        {item.flagNote && (
                          <p className="text-[11px] text-rose-700 dark:text-rose-300">
                            Note: {item.flagNote}
                          </p>
                        )}
                      </div>
                      <Link
                        href={`/projects/${item.projectId}?tab=feed`}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 active:scale-[0.98] transition-all duration-200 text-xs font-medium shrink-0 cursor-pointer"
                      >
                        Inspect →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AI VIVA TAB — links to project workspace, never auto-runs AI */}
          {section === "viva" &&
            renderProjectSelectorState(
              "AI Viva (Project-Scoped)",
              "Select a project to open its dedicated AI Viva tab and generate review prompts on demand. No questions are generated on this dashboard.",
              "viva"
            )}

          {/* TEAM HEALTH TAB */}
          {section === "health" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-4 shadow-sm">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Team Health & Red Zone Signals
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Evidence-based monitoring signals across the selected class
                  scope. These alerts prompt check-in conversations and never
                  imply misconduct.
                </p>
              </div>
              {allAlerts.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>No active Red Zone alerts across selected projects.</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {allAlerts.map((alert) => (
                    <div
                      key={`${alert.projectId}_${alert.id}`}
                      className="rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-rose-800 dark:text-rose-200">
                          {alert.projectName} — {alert.title}
                        </div>
                        <p className="text-rose-900/80 dark:text-rose-100/80">
                          {alert.description}
                        </p>
                      </div>
                      <Link
                        href={`/projects/${alert.projectId}?tab=overview`}
                        className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 hover:border-rose-500 font-semibold shrink-0 active:scale-[0.98] transition-all duration-200"
                      >
                        Review →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ASSESSMENT TAB */}
          {section === "assessment" &&
            renderProjectSelectorState(
              "Faculty-Controlled Assessment & Reports",
              "Select a project to review underlying evidence before assigning grades externally.",
              "overview"
            )}

          {/* SETTINGS TAB */}
          {section === "settings" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-6 space-y-3 text-xs max-w-2xl shadow-sm">
              <h2 className="text-base font-semibold">Faculty Account Settings</h2>
              <dl className="divide-y divide-[#d5dcd8] dark:divide-[#253330]">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4b5f5a] dark:text-[#98aca7]">Name</dt>
                  <dd className="font-medium">{user.name}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4b5f5a] dark:text-[#98aca7]">Email</dt>
                  <dd className="font-mono">{user.email}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4b5f5a] dark:text-[#98aca7]">Role</dt>
                  <dd className="uppercase font-mono">Authorized Faculty</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4b5f5a] dark:text-[#98aca7]">
                    Account Type
                  </dt>
                  <dd className="font-mono">
                    {user.isDemo ? "Fictional Demo Profile" : "Enrolled Credentials"}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </main>
      </div>

      <GuidedTour
        title="Faculty Workspace Tour"
        storageKey="groupproof_faculty_workspace_tour_seen_v1"
        steps={FACULTY_TOUR_STEPS}
        preferredPlacement="right"
      />
    </div>
  );
}
