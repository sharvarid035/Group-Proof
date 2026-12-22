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
import { isSafeEvidenceReference } from "@/lib/security/validation";

interface VivaPanelProps {
  projectId: string;
  viewerRole: UserRole;
  contributions: Contribution[];
}

/**
 * Dedicated AI Viva module inside the project workspace.
 * Generates questions strictly tied to actual logged contributions on demand.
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

  const renderTriggeredBadges = (ids: string[]) => {
    const matched = ids
      .map((id) => contribById.get(id))
      .filter((item): item is Contribution => Boolean(item));
    if (matched.length === 0) return null;

    return (
      <div className="flex flex-wrap items-center gap-2 pt-1.5">
        {matched.map((item) => {
          const safeUrl =
            item.evidenceUrl && isSafeEvidenceReference(item.evidenceUrl)
              ? item.evidenceUrl
              : null;
          return safeUrl ? (
            <a
              key={item.id}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-teal-500/10 text-teal-800 dark:text-teal-200 border border-teal-500/25 hover:bg-teal-500/20 transition-colors"
            >
              <span>Triggered by: {item.title}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          ) : (
            <span
              key={item.id}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-teal-500/10 text-teal-800 dark:text-teal-200 border border-teal-500/25"
            >
              Triggered by: {item.title}
            </span>
          );
        })}
      </div>
    );
  };

  const disclaimer = (
    <div className="rounded-xl border border-teal-500/25 bg-teal-50/70 dark:bg-teal-950/30 px-4 py-2.5 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
      <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
      <span>
        <strong>Review Aid Only:</strong> Questions are grounded strictly in
        logged project contributions for viva preparation and discussion—never
        conclusive proof or automatic grades.
      </span>
    </div>
  );

  if (viewerRole === "student") {
    return (
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                My Contribution-Specific Viva Practice
              </h3>
              {studentViva && (
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  {studentViva.provider}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Generated strictly from your own authored and co-contributed
              entries. Faculty audit prompts are never visible here.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchViva()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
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
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 py-10 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Click <strong>Generate Practice Prompts</strong> when you are ready
            to review questions tied directly to your logged evidence.
          </div>
        ) : studentViva && studentViva.questions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 py-10 px-4 text-center text-xs text-slate-600 dark:text-slate-300">
            No contributions have been logged under your account yet. Log your
            first artifact or invisible work in <strong>Log Evidence</strong> to
            generate contribution-specific viva questions.
          </div>
        ) : studentViva ? (
          <div className="space-y-3.5">
            {studentViva.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-slate-50/70 dark:bg-slate-950/50 p-4 sm:p-5 space-y-2.5 text-xs shadow-xs hover:shadow-md transition-all duration-200"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-teal-600 text-white font-mono text-[11px] font-bold">
                      {idx + 1}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                      {q.domain} · {q.focusTopic}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                    <Lock className="w-3 h-3" /> Private Self-Prep
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {q.question}
                </p>
                {renderTriggeredBadges(q.linkedContributionIds)}
                <p className="text-slate-600 dark:text-slate-400 pt-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Focus hint:
                  </span>{" "}
                  {q.prepTip}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-teal-500/35 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Faculty Viva Review Prompts (Project-Scoped)
            </h3>
            {teacherViva && (
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-teal-600 text-white">
                FACULTY ONLY · {teacherViva.provider}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Generated on demand from the team&apos;s actual logged entries, peer
            flags, and Red Zone signals. Hidden from student views.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchViva()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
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
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 py-10 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Click <strong>Generate Review Prompts</strong> to create
          contribution-specific discussion questions for each student.
        </div>
      ) : teacherViva ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teacherViva.studentAssessments.map((sa) => (
            <div
              key={sa.memberId}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 sm:p-5 space-y-3"
            >
              <div className="border-b border-slate-200/80 dark:border-slate-800 pb-2.5">
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {sa.memberName}
                </h4>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {sa.riskSummary}
                </p>
              </div>

              <div className="space-y-3">
                {sa.questions.map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white dark:bg-slate-900 p-3.5 text-xs space-y-2 shadow-xs transition-all duration-200"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-teal-600 text-white font-mono text-[10px] font-bold">
                          {qIdx + 1}
                        </span>
                        <span className="font-mono text-[10px] uppercase text-teal-700 dark:text-teal-400 font-semibold">
                          {q.auditFocus}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${
                          q.riskSignal === "red_zone" ||
                          q.riskSignal === "flagged_evidence"
                            ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {q.riskSignal.replace("_", " ")}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {q.question}
                    </p>
                    {renderTriggeredBadges(q.linkedContributionIds)}
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Focus hint:
                      </span>{" "}
                      {q.expectedEvidenceHint}
                    </p>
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
