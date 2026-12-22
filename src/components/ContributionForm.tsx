"use client";

import { useState } from "react";
import { CheckCircle2, PlusCircle, Sparkles, Users } from "lucide-react";
import {
  EVIDENCE_TYPE_META,
  type Contribution,
  type EvidenceType,
  type ProjectMember,
} from "@/types/domain";
import { isSafeEvidenceReference } from "@/lib/security/validation";

interface ContributionFormProps {
  projectId: string;
  currentUserId: string;
  domains: string[];
  members: ProjectMember[];
  onCreated: (contribution: Contribution) => void;
}

const DELIVERABLE_TYPES: EvidenceType[] = [
  "github_pr",
  "github_commit",
  "document_slide",
  "doc_citation",
  "design_link",
  "hardware_observation",
  "bug_report",
  "video_demo",
];

const INVISIBLE_TYPES: EvidenceType[] = [
  "offline_research",
  "unsuccessful_experiment",
  "debugging_session",
  "mentoring_unblocking",
  "shared_problem_solving",
];

export function ContributionForm({
  projectId,
  currentUserId,
  domains,
  members,
  onCreated,
}: ContributionFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [domain, setDomain] = useState(domains[0] ?? "Coding");
  const [evidenceType, setEvidenceType] = useState<EvidenceType>("github_pr");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [coContributors, setCoContributors] = useState<string[]>([]);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const teammates = members.filter((m) => m.userId !== currentUserId);

  const toggleCoContributor = (uid: string) => {
    setCoContributors((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleAiClassify = async () => {
    if (!title.trim() && !description.trim()) {
      setError("Enter a title or description before running auto-classification.");
      return;
    }
    setClassifying(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/ai/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          availableDomains: domains,
          evidenceUrl,
        }),
      });
      const data = (await res.json()) as {
        classification?: {
          suggestedDomain: string;
          suggestedEvidenceType: EvidenceType;
          rationale: string;
          provider: string;
        };
        error?: string;
      };
      if (res.ok && data.classification) {
        setDomain(data.classification.suggestedDomain);
        setEvidenceType(data.classification.suggestedEvidenceType);
        setAiNote(
          `[${data.classification.provider}] ${data.classification.rationale}`
        );
      } else {
        setError(data.error ?? "Auto-classification failed.");
      }
    } catch {
      setError("Unable to reach classification endpoint.");
    } finally {
      setClassifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedUrl = evidenceUrl.trim();
    if (trimmedUrl && !isSafeEvidenceReference(trimmedUrl)) {
      setError("Evidence URL must start with https://, http://, or /proof/.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/contributions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          domain,
          evidenceType,
          evidenceUrl: trimmedUrl,
          coContributorIds: coContributors,
          runAiClassification: false,
        }),
      });
      const data = (await res.json()) as {
        contribution?: Contribution;
        error?: string;
      };
      if (!res.ok || !data.contribution) {
        setError(data.error ?? "Failed to log contribution.");
        return;
      }
      setTitle("");
      setDescription("");
      setEvidenceUrl("");
      setCoContributors([]);
      setAiNote(null);
      setSuccess(`Logged "${data.contribution.title}" successfully.`);
      onCreated(data.contribution);
    } catch {
      setError("Network error while logging contribution.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedMeta = EVIDENCE_TYPE_META[evidenceType];

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-6 sm:p-8 space-y-6 shadow-sm hover:shadow-md transition-all duration-200"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Log Evidence or Invisible Work
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Record deliverables, failed experiments, debugging, or mentoring in
            any active project domain.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAiClassify}
          disabled={classifying}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-300 hover:bg-teal-600 hover:text-white active:scale-[0.98] transition-all duration-200 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{classifying ? "Classifying..." : "Suggest Category"}</span>
        </button>
      </div>

      {aiNote && (
        <div className="p-3 text-xs rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-800 dark:text-teal-200">
          {aiNote}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label
            htmlFor="contrib-title"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Contribution Title
          </label>
          <input
            id="contrib-title"
            type="text"
            required
            minLength={3}
            maxLength={180}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Debugging Session: Fixed sensor batch lock or PR #18"
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all"
          />
        </div>

        <div>
          <label
            htmlFor="contrib-domain"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Domain Tag
          </label>
          <select
            id="contrib-domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all"
          >
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="contrib-type"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Evidence Type
          </label>
          <select
            id="contrib-type"
            value={evidenceType}
            onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all"
          >
            <optgroup label="Deliverable Evidence">
              {DELIVERABLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {EVIDENCE_TYPE_META[t].label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Invisible & Collaborative Work">
              {INVISIBLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {EVIDENCE_TYPE_META[t].label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
        {selectedMeta.isInvisibleWork ? (
          <span className="text-amber-700 dark:text-amber-300 font-semibold">
            Invisible Work Category:{" "}
          </span>
        ) : (
          <span className="text-teal-700 dark:text-teal-300 font-semibold">
            Deliverable Category:{" "}
          </span>
        )}
        {selectedMeta.description}
      </div>

      <div>
        <label
          htmlFor="contrib-desc"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Description & Concrete Outcome
        </label>
        <textarea
          id="contrib-desc"
          required
          rows={3}
          minLength={5}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What did you build, test, investigate, or unblock? Include concrete details for viva review."
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all"
        />
      </div>

      <div>
        <label
          htmlFor="contrib-url"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Optional Evidence URL or Local Proof Path
        </label>
        <input
          id="contrib-url"
          type="text"
          maxLength={2048}
          value={evidenceUrl}
          onChange={(e) => setEvidenceUrl(e.target.value)}
          placeholder="https://github.com/... or /proof/..."
          className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all"
        />
      </div>

      {teammates.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <Users className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Co-Contributor Shout-Out (shares 0.5 credit unit)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {teammates.map((tm) => {
              const checked = coContributors.includes(tm.userId);
              return (
                <button
                  key={tm.userId}
                  type="button"
                  onClick={() => toggleCoContributor(tm.userId)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full border active:scale-[0.98] transition-all duration-200 cursor-pointer ${
                    checked
                      ? "bg-teal-600 text-white border-teal-600 shadow-xs"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-teal-500/50 hover:bg-teal-50 dark:hover:bg-teal-950/40"
                  }`}
                >
                  {checked ? "✓ " : "+ "}
                  {tm.userName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3 text-xs rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="p-3 text-xs rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-md shadow-teal-900/15 hover:shadow-lg active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{submitting ? "Logging..." : "Log Contribution"}</span>
        </button>
      </div>
    </form>
  );
}
