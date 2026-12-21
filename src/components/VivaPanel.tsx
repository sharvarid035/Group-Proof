"use client";

import { useState } from "react";
import {
  ExternalLink,
  Info,
  Lock,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type {
  Contribution,
  StudentVivaResponse,
  TeacherVivaResponse,
  UserRole,
} from "@/types/domain";
import { isSafeHttpUrl } from "@/lib/security/validation";

interface VivaPanelProps {
  projectId: string;
  viewerRole: UserRole;
  contributions: Contribution[];
}

/**
 * Dedicated AI Viva module inside the project workspace.
 * Does NOT auto-fire LLM requests on mount — requires explicit user action
 * to prevent unnecessary API cost/latency.
 */
export function VivaPanel({
  projectId,
  viewerRole,
  contributions,
}: VivaPanelProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [studentViva, setStudentViva] = useState<StudentVivaResponse | null>(null);
  const [teacherViva, setTeacherViva] = useState<TeacherVivaResponse | null>(null);

  const fetchViva = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint =
        viewerRole === "teacher"
          ? `/api/projects/${projectId}/viva/audit`
          : `/api/projects/${projectId}/viva/practice`;
      const res = await fetch(endpoint, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(
          (data as { error?: string }).error ?? "Failed to generate viva prompts."
        );
        return;
      }
      if (viewerRole === "teacher") {
        setTeacherViva(data as TeacherVivaResponse);
      } else {
        setStudentViva(data as StudentVivaResponse);
      }
    } catch {
      setError("Network error while generating viva prompts.");
    } finally {
      setLoading(false);
    }
  };

  const contribById = new Map(contributions.map((c) => [c.id, c]));

  const renderArtifactLinks = (ids: string[]) => {
    if (ids.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
        <span className="text-[#4b5f5a] dark:text-[#98aca7] font-mono">
          Grounded in:
        </span>
        {ids.map((id) => {
          const item = contribById.get(id);
          if (!item) return null;
          const safeUrl =
            item.evidenceUrl && isSafeHttpUrl(item.evidenceUrl)
              ? item.evidenceUrl
              : null;
          return safeUrl ? (
            <a
              key={id}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border border-[#d5dcd8] dark:border-[#253330] text-[#0f766e] dark:text-teal-400 hover:underline font-mono"
            >
              <span>{item.title}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          ) : (
            <span
              key={id}
              className="px-1.5 py-0.5 rounded-sm border border-[#d5dcd8] dark:border-[#253330] font-mono text-[#4b5f5a] dark:text-[#98aca7]"
            >
              {item.title}
            </span>
          );
        })}
      </div>
    );
  };

  const disclaimer = (
    <div className="rounded-md border border-[#0f766e]/25 bg-[#0f766e]/5 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#233833] dark:text-[#c7d6d2]">
      <Info className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 mt-0.5" />
      <span>
        <strong>Review Aid Only:</strong> Generated prompts support viva
        preparation and faculty discussion. They are never conclusive proof of
        authorship, misconduct, or automatic grading decisions.
      </span>
    </div>
  );

  if (viewerRole === "student") {
    return (
      <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d5dcd8] dark:border-[#253330] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
              <h3 className="text-sm font-semibold">
                My Practice Viva Prompts
              </h3>
              {studentViva && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm border border-[#d5dcd8] dark:border-[#253330]">
                  provider: {studentViva.provider}
                </span>
              )}
            </div>
            <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
              Scoped strictly to your own logged contributions and co-contributor
              work. Faculty audit prompts are never visible here.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchViva()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0f766e] text-white hover:bg-[#0b5d56] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>
              {loading
                ? "Generating..."
                : studentViva
                ? "Regenerate Practice"
                : "Generate Practice Prompts"}
            </span>
          </button>
        </div>

        {disclaimer}

        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        {!studentViva && !loading ? (
          <div className="rounded-md border border-dashed border-[#d5dcd8] dark:border-[#253330] py-10 px-4 text-center text-xs text-[#4b5f5a] dark:text-[#98aca7]">
            Click <strong>Generate Practice Prompts</strong> when you are ready
            to prepare. No AI request is sent automatically.
          </div>
        ) : studentViva ? (
          <div className="space-y-3">
            {studentViva.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#0f766e] dark:text-teal-400">
                    Q{idx + 1} · {q.domain} · {q.focusTopic}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#4b5f5a] dark:text-[#98aca7]">
                    <Lock className="w-3 h-3" /> Private Self-Prep
                  </span>
                </div>
                <p className="text-sm font-medium leading-snug">{q.question}</p>
                <p className="text-[#4b5f5a] dark:text-[#98aca7]">
                  <span className="font-semibold text-[#102420] dark:text-[#eef3f1]">
                    Prep tip:
                  </span>{" "}
                  {q.prepTip}
                </p>
                {renderArtifactLinks(q.linkedContributionIds)}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-md border border-[#0f766e]/40 bg-white dark:bg-[#121a18] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d5dcd8] dark:border-[#253330] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
            <h3 className="text-sm font-semibold">
              Faculty Viva Review Prompts (Project-Scoped)
            </h3>
            {teacherViva && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-[#0f766e] text-white">
                FACULTY ONLY · {teacherViva.provider}
              </span>
            )}
          </div>
          <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
            Generated on demand from this project&apos;s recorded evidence, peer
            flags, and Red Zone signals. Hidden from student views.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchViva()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0f766e] text-white hover:bg-[#0b5d56] disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>
            {loading
              ? "Generating..."
              : teacherViva
              ? "Regenerate Review Prompts"
              : "Generate Review Prompts"}
          </span>
        </button>
      </div>

      {disclaimer}

      {error && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {!teacherViva && !loading ? (
        <div className="rounded-md border border-dashed border-[#d5dcd8] dark:border-[#253330] py-10 px-4 text-center text-xs text-[#4b5f5a] dark:text-[#98aca7]">
          No prompts generated yet. Click{" "}
          <strong>Generate Review Prompts</strong> to draft discussion questions
          on demand.
        </div>
      ) : teacherViva ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teacherViva.studentAssessments.map((sa) => (
            <div
              key={sa.memberId}
              className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] p-4 space-y-3"
            >
              <div className="border-b border-[#d5dcd8] dark:border-[#253330] pb-2">
                <h4 className="font-semibold text-sm">{sa.memberName}</h4>
                <p className="text-[11px] font-mono text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                  {sa.riskSummary}
                </p>
              </div>

              <div className="space-y-2.5">
                {sa.questions.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase text-[#0f766e] dark:text-teal-400 font-semibold">
                        {q.auditFocus}
                      </span>
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 rounded-sm border ${
                          q.riskSignal === "red_zone" ||
                          q.riskSignal === "flagged_evidence"
                            ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            : "border-[#d5dcd8] dark:border-[#253330] text-[#4b5f5a] dark:text-[#98aca7]"
                        }`}
                      >
                        {q.riskSignal.replace("_", " ")}
                      </span>
                    </div>
                    <p className="font-medium leading-snug">{q.question}</p>
                    <p className="text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                      <span className="font-semibold text-[#102420] dark:text-[#eef3f1]">
                        What to listen for:
                      </span>{" "}
                      {q.expectedEvidenceHint}
                    </p>
                    {renderArtifactLinks(q.linkedContributionIds)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
