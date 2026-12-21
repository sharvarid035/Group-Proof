/**
 * Teacher Productivity Feature Contracts (INTERFACES ONLY).
 * No fake PDF reports, queue rankings, or placeholder analytics belong in the foundation.
 *
 * Ownership:
 * - PDF Reports: Developer 4 (Red Zone & Assessment) — consuming data from Devs 1, 2, 3
 * - Smart Evaluation Queue: Developer 4 (Red Zone & Assessment)
 * - Class-Wide Personalized Viva Planning: Developer 3 (AI Viva)
 * - Evidence-Backed Faculty Assessment: Developer 4 (Red Zone & Assessment)
 */

import type { VivaDifficulty } from "./viva";

/* -------------------------------------------------------------------------- */
/* 1. PDF Reports (class-wise, group-wise, individual) — Owner: Developer 4   */
/* -------------------------------------------------------------------------- */

export type ReportScope = "class" | "group" | "individual";

export interface PdfReportRequest {
  scope: ReportScope;
  requestedByFacultyId: string;
  classId?: string;
  projectId?: string;
  studentId?: string;
  includeInvisibleWork: boolean;
  includePeerConfirmations: boolean;
  includeConfidentialFacultyNotes: boolean;
  includeRedZoneSignals: boolean;
  dateRange?: { startIso: string; endIso: string } | null;
}

export interface PdfReportArtifact {
  id: string;
  scope: ReportScope;
  title: string;
  generatedAt: string;
  generatedByFacultyId: string;
  sourceProjectIds: string[];
  contentType: "application/pdf";
  filename: string;
  /** Disclaimer mandatory on every exported report. */
  fairnessDisclaimer: string;
}

export interface ReportGeneratorContract {
  generateReport(request: PdfReportRequest): Promise<{
    artifact: PdfReportArtifact;
    bytes: Uint8Array;
  }>;
}

/* -------------------------------------------------------------------------- */
/* 2. Smart Evaluation Queue — Owner: Developer 4                             */
/* -------------------------------------------------------------------------- */

export type EvaluationQueuePriority = "high" | "medium" | "low";

export interface EvaluationQueueItem {
  projectId: string;
  projectName: string;
  classId?: string | null;
  priority: EvaluationQueuePriority;
  reasons: (
    | "active_red_zone"
    | "flagged_evidence"
    | "confidential_flag"
    | "unconfirmed_backlog"
    | "upcoming_milestone"
    | "pending_viva_review"
  )[];
  flaggedCount: number;
  redZoneCount: number;
  pendingReviewCount: number;
  lastActivityAt: string | null;
  /** Human-readable explanation of why this project appeared in the queue. */
  explanation: string;
}

export interface SmartEvaluationQueueContract {
  rankAuthorizedProjects(input: {
    facultyId: string;
    classId?: string | null;
  }): Promise<EvaluationQueueItem[]>;
}

/* -------------------------------------------------------------------------- */
/* 3. Class-Wide Personalized Viva Planning — Owner: Developer 3              */
/* -------------------------------------------------------------------------- */

export interface VivaPlanEntry {
  projectId: string;
  projectName: string;
  studentId: string;
  studentName: string;
  assignedDomains: string[];
  recommendedDifficulty: VivaDifficulty;
  targetDurationMinutes: number;
  linkedContributionCount: number;
  linkedFlaggedCount: number;
  scheduledSlotIso?: string | null;
  sessionId?: string | null;
}

export interface ClassVivaPlan {
  id: string;
  classId: string;
  facultyId: string;
  title: string;
  totalEstimatedMinutes: number;
  entries: VivaPlanEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ClassVivaPlannerContract {
  buildDraftPlan(input: {
    classId: string;
    facultyId: string;
    title: string;
    defaultMinutesPerStudent: number;
  }): Promise<ClassVivaPlan>;
}

/* -------------------------------------------------------------------------- */
/* 4. Evidence-Backed Faculty Assessment — Owner: Developer 4                 */
/* -------------------------------------------------------------------------- */

export interface EvidenceBackedAssessmentDraft {
  projectId: string;
  studentId: string;
  facultyId: string;
  classId?: string | null;
  rubricCriterionScores: Record<string, number>;
  supportingContributionIds: string[];
  supportingVivaObservationIds: string[];
  acknowledgedRedZoneIds: string[];
  facultyComments: string;
  finalScore: number | null;
  status: "draft" | "finalized";
  updatedAt: string;
}

export interface FacultyAssessmentServiceContract {
  saveDraft(
    draft: EvidenceBackedAssessmentDraft
  ): Promise<EvidenceBackedAssessmentDraft>;
  finalizeAssessment(input: {
    projectId: string;
    studentId: string;
    facultyId: string;
  }): Promise<EvidenceBackedAssessmentDraft>;
}
