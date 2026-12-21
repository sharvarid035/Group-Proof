"use client";

import { useState } from "react";
import { CheckCircle2, PlusCircle, Sparkles, Users } from "lucide-react";
import {
  EVIDENCE_TYPE_META,
  type Contribution,
  type EvidenceType,
  type ProjectMember,
} from "@/types/domain";
import { isSafeHttpUrl } from "@/lib/security/validation";

interface ContributionFormProps {
  projectId: string;
  currentUserId: string;
  domains: string[];
  members: ProjectMember[];
  onCreated: (contribution: Contribution) => void;
}

const DELIVERABLE_TYPES: EvidenceType[] = [
  "github_pr",
  "document_slide",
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
    if (trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
      setError("Evidence URL must start with https:// or http://.");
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
          runAiClassification: false, // avoids redundant LLM latency on submit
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
      className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d5dcd8] dark:border-[#253330] pb-3">
        <div>
          <h3 className="text-sm font-semibold">Log Evidence or Invisible Work</h3>
          <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7]">
            Record deliverables, failed experiments, debugging, or mentoring in
            any active project domain.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAiClassify}
          disabled={classifying}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#0f766e]/40 bg-[#0f766e]/5 text-[#0f766e] dark:text-teal-300 hover:bg-[#0f766e]/10 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{classifying ? "Classifying..." : "Suggest Category"}</span>
        </button>
      </div>

      {aiNote && (
        <div className="p-2.5 text-xs rounded-md border border-[#0f766e]/30 bg-[#0f766e]/5 text-[#0f766e] dark:text-teal-300">
          {aiNote}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label htmlFor="contrib-title" className="block text-xs font-medium mb-1">
            Title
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
            className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
          />
        </div>

        <div>
          <label htmlFor="contrib-domain" className="block text-xs font-medium mb-1">
            Domain Tag
          </label>
          <select
            id="contrib-domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
          >
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="contrib-type" className="block text-xs font-medium mb-1">
            Evidence Type
          </label>
          <select
            id="contrib-type"
            value={evidenceType}
            onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
            className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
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

      <p className="text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
        {selectedMeta.isInvisibleWork ? (
          <span className="text-amber-700 dark:text-amber-300 font-medium">
            Invisible Work Category:{" "}
          </span>
        ) : null}
        {selectedMeta.description}
      </p>

      <div>
        <label htmlFor="contrib-desc" className="block text-xs font-medium mb-1">
          Description & Concrete Outcome
        </label>
        <textarea
          id="contrib-desc"
          required
          rows={2}
          minLength={5}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What did you build, test, investigate, or unblock?"
          className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
        />
      </div>

      <div>
        <label htmlFor="contrib-url" className="block text-xs font-medium mb-1">
          Optional Evidence URL (https:// or http://)
        </label>
        <input
          id="contrib-url"
          type="url"
          maxLength={2048}
          value={evidenceUrl}
          onChange={(e) => setEvidenceUrl(e.target.value)}
          placeholder="https://github.com/..."
          className="w-full px-3 py-2 text-sm font-mono rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
        />
      </div>

      {teammates.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-1.5 text-xs font-medium">
            <Users className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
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
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                    checked
                      ? "bg-[#0f766e] text-white border-[#0f766e]"
                      : "border-[#d5dcd8] dark:border-[#253330] hover:border-[#0f766e]"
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
          className="p-2.5 text-xs rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="p-2.5 text-xs rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{success}</span>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#0f766e] text-white hover:bg-[#0b5d56] disabled:opacity-50 cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>{submitting ? "Logging..." : "Log Contribution"}</span>
        </button>
      </div>
    </form>
  );
}
