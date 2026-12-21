"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  Lock,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import {
  EVIDENCE_TYPE_META,
  type Contribution,
  type PeerConfirmation,
  type UserRole,
} from "@/types/domain";
import { isSafeHttpUrl } from "@/lib/security/validation";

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

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Project Evidence Feed ({filtered.length})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Recorded contributions across all domains with peer confirmations and
            shared credit.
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
            const meta = EVIDENCE_TYPE_META[item.evidenceType];
            const confirms = item.confirmations.filter(
              (r) => r.status === "confirm"
            );
            const flags = item.confirmations.filter((r) => r.status === "flag");
            const myReview = item.confirmations.find(
              (r) => r.userId === currentUserId
            );
            const canPeerReview =
              viewerRole === "student" && item.authorId !== currentUserId;
            const safeUrl =
              item.evidenceUrl && isSafeHttpUrl(item.evidenceUrl)
                ? item.evidenceUrl
                : null;

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-slate-50/60 dark:bg-slate-950/50 p-4 sm:p-5 space-y-2.5 text-xs shadow-xs hover:shadow-md transition-all duration-200"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">{item.title}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-300 border border-[#0f766e]/25">
                        {item.domain}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm border border-[#d5dcd8] dark:border-[#253330]">
                        {meta?.label ?? item.evidenceType}
                      </span>
                      {item.isInvisibleWork && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                          <Sparkles className="w-2.5 h-2.5" /> Invisible Work
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#4b5f5a] dark:text-[#98aca7] font-mono">
                      Logged by{" "}
                      <span className="font-semibold text-[#102420] dark:text-[#eef3f1]">
                        {item.authorName}
                      </span>{" "}
                      · {formatUtcTimestamp(item.createdAt)}
                    </p>
                  </div>

                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#d5dcd8] dark:border-[#253330] hover:border-blue-600/50 dark:hover:border-blue-400/50 hover:bg-[#eff2f0] dark:hover:bg-[#192422] active:scale-[0.98] transition-all duration-200 text-[#0f766e] dark:text-teal-400 font-mono text-[11px] shrink-0 cursor-pointer"
                    >
                      <span>Evidence Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <p className="text-[#233833] dark:text-[#c7d6d2] leading-relaxed">
                  {item.description}
                </p>

                {item.coContributors.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[#4b5f5a] dark:text-[#98aca7]">
                      <Users className="w-3 h-3 text-[#0f766e] dark:text-teal-400" />{" "}
                      Co-contributor shout-out (0.5 credit):
                    </span>
                    {item.coContributors.map((cc) => (
                      <span
                        key={cc.userId}
                        className="px-2 py-0.5 rounded-sm bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-200 border border-[#0f766e]/25 font-medium"
                      >
                        @{cc.userName}
                      </span>
                    ))}
                  </div>
                )}

                {flags.length > 0 && (
                  <div className="p-2.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200 space-y-1">
                    {flags.map((f) => (
                      <p key={f.id} className="text-[11px] flex items-start gap-1.5">
                        {f.isConfidential && (
                          <Lock
                            className="w-3 h-3 shrink-0 mt-0.5"
                            aria-label="Confidential flag"
                          />
                        )}
                        <span>
                          <span className="font-semibold">
                            {f.isConfidential
                              ? `Confidential note (${viewerRole === "teacher" ? f.userName : "visible only to you & faculty"}):`
                              : `Flagged by ${f.userName}:`}
                          </span>{" "}
                          {f.note || "Needs clarification or artifact verification."}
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
                          ? ` (${confirms.map((c) => c.userName.split(" ")[0]).join(", ")})`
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
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                          myReview?.status === "confirm"
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "border-[#d5dcd8] dark:border-[#253330] hover:border-emerald-600"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>
                          {myReview?.status === "confirm" ? "Confirmed" : "Confirm"}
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
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                          myReview?.status === "flag"
                            ? "bg-rose-600 text-white border-rose-600"
                            : "border-[#d5dcd8] dark:border-[#253330] hover:border-rose-600"
                        }`}
                      >
                        <Flag className="w-3 h-3" />
                        <span>{myReview?.status === "flag" ? "Flagged" : "Flag"}</span>
                      </button>
                    </div>
                  )}
                </div>

                {flaggingId === item.id && (
                  <div className="p-3 rounded-md border border-rose-500/30 bg-[#f6f7f5] dark:bg-[#0b100f] space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <label className="sr-only" htmlFor={`flag-note-${item.id}`}>
                        Flag note
                      </label>
                      <input
                        id={`flag-note-${item.id}`}
                        type="text"
                        maxLength={500}
                        value={flagNote}
                        onChange={(e) => setFlagNote(e.target.value)}
                        placeholder="Optional note (e.g., Missing test output or broken PR link)"
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-rose-500/40 bg-white dark:bg-[#121a18]"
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
                        className="px-3 py-1.5 text-xs rounded-md bg-rose-600 text-white font-medium cursor-pointer"
                      >
                        Submit Flag
                      </button>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#4b5f5a] dark:text-[#98aca7] cursor-pointer">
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
    </div>
  );
}
