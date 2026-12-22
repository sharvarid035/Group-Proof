"use client";

import { useEffect, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Flag,
  GitBranch,
  Lock,
  Palette,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  EVIDENCE_TYPE_META,
  type Contribution,
  type PeerConfirmation,
  type UserRole,
} from "@/types/domain";
import { deriveProofDetails } from "@/lib/domain/proofMetadata";

interface ActivityFeedProps {
  projectId: string;
  contributions: Contribution[];
  domains: string[];
  currentUserId: string;
  viewerRole: UserRole;
  onReviewUpdated: (
    contributionId: string,
    confirmations: PeerConfirmation[]
  ) => void;
}

function formatUtcTimestamp(iso: string): string {
  return iso.slice(0, 16).replace("T", " ") + " UTC";
}

function getTypePillTone(badgeLabel: string, isInvisible: boolean): string {
  if (isInvisible) {
    return "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30";
  }
  switch (badgeLabel) {
    case "GitHub":
    case "GitHub PR":
      return "bg-sky-500/10 text-sky-800 dark:text-sky-300 border-sky-500/30";
    case ".DOCX":
      return "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/30";
    case "Canva":
      return "bg-indigo-500/10 text-indigo-800 dark:text-indigo-300 border-indigo-500/30";
    case "Hardware / IoT":
      return "bg-teal-500/12 text-teal-800 dark:text-teal-300 border-teal-500/35";
    default:
      return "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  }
}

function TypeBadgeIcon({ badgeLabel }: { badgeLabel: string }) {
  switch (badgeLabel) {
    case "GitHub":
    case "GitHub PR":
      return <GitBranch className="w-3 h-3 shrink-0" />;
    case ".DOCX":
      return <FileText className="w-3 h-3 shrink-0" />;
    case "Canva":
      return <Palette className="w-3 h-3 shrink-0" />;
    case "Hardware / IoT":
      return <Cpu className="w-3 h-3 shrink-0" />;
    default:
      return null;
  }
}

export function ActivityFeed({
  projectId,
  contributions,
  domains,
  currentUserId,
  viewerRole,
  onReviewUpdated,
}: ActivityFeedProps) {
  const [filterMode, setFilterMode] = useState<
    "all" | "invisible" | "flagged"
  >("all");
  const [domainFilter, setDomainFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [flaggingId, setFlaggingId] = useState<string | null>(null);
  const [flagNote, setFlagNote] = useState("");
  const [flagConfidential, setFlagConfidential] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inspectedItem, setInspectedItem] = useState<Contribution | null>(null);

  useEffect(() => {
    if (!inspectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectedItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectedItem]);

  const q = searchQuery.trim().toLowerCase();
  const filtered = contributions.filter((c) => {
    if (filterMode === "invisible" && !c.isInvisibleWork) return false;
    if (
      filterMode === "flagged" &&
      !c.confirmations.some((r) => r.status === "flag")
    ) {
      return false;
    }
    if (domainFilter !== "all" && c.domain !== domainFilter) return false;
    if (q) {
      const matches =
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.authorName.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  const submitReview = async (
    contributionId: string,
    status: "confirm" | "flag" | "clear",
    note?: string,
    isConfidential = false
  ) => {
    setBusyId(contributionId);
    setError(null);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/contributions/${contributionId}/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, note, isConfidential }),
        }
      );
      const data = (await res.json()) as {
        confirmations?: PeerConfirmation[];
        error?: string;
      };
      if (!res.ok || !data.confirmations) {
        setError(data.error ?? "Unable to save peer review action.");
        return;
      }
      onReviewUpdated(contributionId, data.confirmations);
      setFlaggingId(null);
      setFlagNote("");
      setFlagConfidential(false);
    } catch {
      setError("Network error while saving peer review action.");
    } finally {
      setBusyId(null);
    }
  };

  const inspectedProof = inspectedItem ? deriveProofDetails(inspectedItem) : null;

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Project Evidence Feed ({filtered.length})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Recorded contributions across all domains with verifiable proof
            inspectors, peer confirmations, and shared credit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search evidence..."
              aria-label="Search evidence feed"
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
            />
          </div>

          {(["all", "invisible", "flagged"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterMode(mode)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl border cursor-pointer active:scale-[0.98] transition-all duration-200 ${
                filterMode === mode
                  ? "bg-teal-600 text-white border-teal-600 shadow-xs"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400/60 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700 dark:hover:text-teal-300"
              }`}
            >
              {mode === "all"
                ? "All Logs"
                : mode === "invisible"
                ? "Invisible Work"
                : "Flagged"}
            </button>
          ))}

          <label className="sr-only" htmlFor="feed-domain-filter">
            Filter feed by domain
          </label>
          <select
            id="feed-domain-filter"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            <option value="all">All Domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 text-xs rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
          No contributions match the current filter.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const proof = deriveProofDetails(item);
            const confirms = item.confirmations.filter(
              (r) => r.status === "confirm"
            );
            const flags = item.confirmations.filter((r) => r.status === "flag");
            const myReview = item.confirmations.find(
              (r) => r.userId === currentUserId
            );
            const canPeerReview =
              viewerRole === "student" && item.authorId !== currentUserId;

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-slate-50/60 dark:bg-slate-950/50 p-4 sm:p-5 space-y-2.5 text-xs shadow-xs hover:shadow-md transition-all duration-200"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {item.title}
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-800 dark:text-teal-300 border border-teal-500/25">
                        {item.domain}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getTypePillTone(
                          proof.badgeLabel,
                          item.isInvisibleWork
                        )}`}
                      >
                        <TypeBadgeIcon badgeLabel={proof.badgeLabel} />
                        <span>{proof.badgeLabel}</span>
                      </span>
                      {item.isInvisibleWork && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                          <Sparkles className="w-2.5 h-2.5" /> Invisible Work
                        </span>
                      )}
                      {proof.isDemoArtifact && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          <BadgeCheck className="w-3 h-3 shrink-0" />
                          <span>Sample Verified Demo Evidence</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      Logged by{" "}
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {item.authorName}
                      </span>{" "}
                      · {formatUtcTimestamp(item.createdAt)}
                      {proof.repoName && ` · Repo: ${proof.repoName}`}
                      {proof.platformName &&
                        !proof.repoName &&
                        ` · Platform: ${proof.platformName}`}
                      {proof.fileName && ` · File: ${proof.fileName}`}
                    </p>
                  </div>

                  {/* Card Actions: View Proof + Open / Download */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInspectedItem(item)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-teal-500/40 bg-teal-50/80 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 hover:bg-teal-600 hover:text-white hover:border-teal-600 active:scale-[0.98] transition-all duration-200 font-medium text-[11px] cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View Proof</span>
                    </button>

                    {proof.safeUrl &&
                      (proof.isDownloadableDoc ? (
                        <a
                          href={proof.safeUrl}
                          download={proof.fileName ?? true}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500/50 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-teal-700 dark:text-teal-300 active:scale-[0.98] transition-all duration-200 font-mono text-[11px] cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download</span>
                        </a>
                      ) : (
                        <a
                          href={proof.safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500/50 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-teal-700 dark:text-teal-300 active:scale-[0.98] transition-all duration-200 font-mono text-[11px] cursor-pointer"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                  </div>
                </div>

                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>

                {/* Inline Hardware / IoT Photo Thumbnail */}
                {proof.previewImageUrl && (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 rounded-xl border border-teal-500/25 bg-white/85 dark:bg-slate-900/85 p-2.5">
                    <button
                      type="button"
                      onClick={() => setInspectedItem(item)}
                      aria-label={`Inspect ${item.title} photo`}
                      className="group relative shrink-0 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-teal-500 transition-all cursor-pointer"
                    >
                      <img
                        src={proof.previewImageUrl}
                        alt={item.title}
                        className="w-32 h-20 object-cover block group-hover:scale-105 transition-transform duration-200"
                      />
                    </button>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-500/12 text-teal-800 dark:text-teal-300 border border-teal-500/30">
                          <Cpu className="w-3 h-3" />
                          <span>Hardware / IoT Preview</span>
                        </span>
                        {proof.fileName && (
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {proof.fileName}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                        {proof.isDemoArtifact
                          ? "9V breadboard wiring with resistors, capacitor, jumper leads & status LEDs. Click thumbnail or View Proof to inspect full bench notes."
                          : "Click thumbnail or View Proof to inspect full hardware observation & bench notes."}
                      </p>
                    </div>
                  </div>
                )}

                {/* Inline .DOCX Pill & Citation Excerpt */}
                {(item.evidenceType === "doc_citation" || proof.isDownloadableDoc) &&
                  proof.excerptBody && (
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-950/25 p-3 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30">
                          <FileText className="w-3 h-3" />
                          <span>.DOCX</span>
                        </span>
                        {proof.fileName && (
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-emerald-500/25">
                            {proof.fileName}
                          </span>
                        )}
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                          Citation Excerpt
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                        {proof.excerptBody}
                      </p>
                    </div>
                  )}

                {item.coContributors.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <Users className="w-3 h-3 text-teal-600 dark:text-teal-400" />{" "}
                      Co-contributor shout-out (0.5 credit):
                    </span>
                    {item.coContributors.map((cc) => (
                      <span
                        key={cc.userId}
                        className="px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-800 dark:text-teal-200 border border-teal-500/25 font-medium"
                      >
                        @{cc.userName}
                      </span>
                    ))}
                  </div>
                )}

                {flags.length > 0 && (
                  <div className="p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200 space-y-1">
                    {flags.map((f) => (
                      <p
                        key={f.id}
                        className="text-[11px] flex items-start gap-1.5"
                      >
                        {f.isConfidential && (
                          <Lock
                            className="w-3 h-3 shrink-0 mt-0.5"
                            aria-label="Confidential flag"
                          />
                        )}
                        <span>
                          <span className="font-semibold">
                            {f.isConfidential
                              ? `Confidential note (${
                                  viewerRole === "teacher"
                                    ? f.userName
                                    : "visible only to you & faculty"
                                }):`
                              : `Flagged by ${f.userName}:`}
                          </span>{" "}
                          {f.note ||
                            "Needs clarification or artifact verification."}
                        </span>
                      </p>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {confirms.length} confirmed
                        {confirms.length > 0
                          ? ` (${confirms
                              .map((c) => c.userName.split(" ")[0])
                              .join(", ")})`
                          : ""}
                      </span>
                    </span>
                    {flags.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <Flag className="w-3.5 h-3.5" /> {flags.length} flagged
                      </span>
                    )}
                  </div>

                  {canPeerReview && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void submitReview(
                            item.id,
                            myReview?.status === "confirm" ? "clear" : "confirm"
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                          myReview?.status === "confirm"
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "border-slate-200 dark:border-slate-700 hover:border-emerald-600"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>
                          {myReview?.status === "confirm"
                            ? "Confirmed"
                            : "Confirm"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => {
                          if (myReview?.status === "flag") {
                            void submitReview(item.id, "clear");
                          } else {
                            setFlaggingId(
                              flaggingId === item.id ? null : item.id
                            );
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                          myReview?.status === "flag"
                            ? "bg-rose-600 text-white border-rose-600"
                            : "border-slate-200 dark:border-slate-700 hover:border-rose-600"
                        }`}
                      >
                        <Flag className="w-3 h-3" />
                        <span>
                          {myReview?.status === "flag" ? "Flagged" : "Flag"}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {flaggingId === item.id && (
                  <div className="p-3 rounded-xl border border-rose-500/30 bg-white dark:bg-slate-900 space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <label
                        className="sr-only"
                        htmlFor={`flag-note-${item.id}`}
                      >
                        Flag note
                      </label>
                      <input
                        id={`flag-note-${item.id}`}
                        type="text"
                        maxLength={500}
                        value={flagNote}
                        onChange={(e) => setFlagNote(e.target.value)}
                        placeholder="Optional note (e.g., Missing test output or broken PR link)"
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-rose-500/40 bg-slate-50 dark:bg-slate-950"
                      />
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void submitReview(
                            item.id,
                            "flag",
                            flagNote,
                            flagConfidential
                          )
                        }
                        className="px-3 py-1.5 text-xs rounded-lg bg-rose-600 text-white font-medium cursor-pointer"
                      >
                        Submit Flag
                      </button>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={flagConfidential}
                        onChange={(e) => setFlagConfidential(e.target.checked)}
                        className="accent-rose-600"
                      />
                      <Lock className="w-3 h-3" />
                      <span>
                        Confidential (visible only to you and linked faculty)
                      </span>
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Proof Inspector Slide-Over Drawer */}
      {inspectedItem && inspectedProof && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Proof Inspector: ${inspectedItem.title}`}
        >
          <div
            aria-hidden="true"
            onClick={() => setInspectedItem(null)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs transition-opacity"
          />

          <aside className="relative z-10 w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
            {/* Drawer Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getTypePillTone(
                      inspectedProof.badgeLabel,
                      inspectedItem.isInvisibleWork
                    )}`}
                  >
                    <TypeBadgeIcon badgeLabel={inspectedProof.badgeLabel} />
                    <span>{inspectedProof.badgeLabel}</span>
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-800 dark:text-teal-300 border border-teal-500/25">
                    {inspectedItem.domain}
                  </span>
                  {inspectedProof.isDemoArtifact && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      <BadgeCheck className="w-3 h-3" />
                      <span>Sample Verified Demo Evidence</span>
                    </span>
                  )}
                </div>

                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {inspectedItem.title}
                </h4>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  Author: {inspectedItem.authorName} ·{" "}
                  {formatUtcTimestamp(inspectedItem.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setInspectedItem(null)}
                aria-label="Close proof inspector"
                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
              {/* Hardware Image Preview */}
              {inspectedProof.previewImageUrl && (
                <div className="space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    Hardware / IoT Circuit Photo Preview
                  </p>
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 overflow-hidden">
                    <img
                      src={inspectedProof.previewImageUrl}
                      alt={inspectedItem.title}
                      className="w-full max-h-72 object-contain block mx-auto"
                    />
                  </div>
                </div>
              )}

              {/* Hardware Circuit Specs */}
              {inspectedProof.hardwareSpecs && (
                <div className="rounded-2xl border border-teal-500/30 bg-teal-50/70 dark:bg-teal-950/30 p-4 space-y-2">
                  <p className="font-semibold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>Bench Test Inspection Notes</span>
                  </p>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {inspectedProof.hardwareSpecs.map((spec) => (
                      <li key={spec}>{spec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* .DOCX Excerpt & Citation Metadata */}
              {inspectedProof.excerptBody && (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/25 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{inspectedProof.excerptTitle}</span>
                    </p>
                    {inspectedProof.fileName && (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300">
                        {inspectedProof.fileName}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {inspectedProof.excerptBody}
                  </p>
                  {inspectedProof.excerptHighlights && (
                    <ul className="space-y-1 pt-1 text-[11px] text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {inspectedProof.excerptHighlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Repo / Design Platform Metadata Card */}
              {(inspectedProof.repoName || inspectedProof.platformName) && (
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {inspectedProof.repoName
                        ? `Repository: ${inspectedProof.repoName}`
                        : `Platform: ${inspectedProof.platformName}`}
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25">
                      External Link
                    </span>
                  </div>
                  {inspectedProof.safeUrl && (
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">
                      {inspectedProof.safeUrl}
                    </p>
                  )}
                </div>
              )}

              {/* Description & Logged Metadata */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Contribution Summary
                </p>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {inspectedItem.description}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5 text-[11px] bg-slate-50/50 dark:bg-slate-950/40">
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">Category:</span>{" "}
                  {EVIDENCE_TYPE_META[inspectedItem.evidenceType]?.label ??
                    inspectedItem.evidenceType}
                </p>
                {inspectedItem.coContributors.length > 0 && (
                  <p className="text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">Co-contributors:</span>{" "}
                    {inspectedItem.coContributors
                      .map((c) => c.userName)
                      .join(", ")}
                  </p>
                )}
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">Peer Verification:</span>{" "}
                  {
                    inspectedItem.confirmations.filter(
                      (r) => r.status === "confirm"
                    ).length
                  }{" "}
                  confirmations ·{" "}
                  {
                    inspectedItem.confirmations.filter(
                      (r) => r.status === "flag"
                    ).length
                  }{" "}
                  flags
                </p>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between gap-3">
              {inspectedProof.safeUrl ? (
                inspectedProof.isDownloadableDoc ? (
                  <a
                    href={inspectedProof.safeUrl}
                    download={inspectedProof.fileName ?? true}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white text-xs font-semibold shadow-sm hover:shadow-md active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .DOCX Proof</span>
                  </a>
                ) : (
                  <a
                    href={inspectedProof.safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white text-xs font-semibold shadow-sm hover:shadow-md active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span>
                      {inspectedProof.isLocalFile
                        ? "Open Full Asset"
                        : "Open External Proof"}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  No external file URL attached
                </span>
              )}

              <button
                type="button"
                onClick={() => setInspectedItem(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
