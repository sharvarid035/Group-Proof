export type VivaDifficulty = "foundational" | "intermediate" | "advanced";
export type VivaQuestionStatus = "draft" | "approved" | "rejected";

export interface StudentPracticeQuestion {
  id: string;
  question: string;
  domain: string;
  focusTopic: string;
  difficulty?: VivaDifficulty;
  linkedContributionIds: string[];
  prepTip: string;
}

export interface TeacherAuditQuestion {
  id: string;
  targetMemberId: string;
  targetMemberName: string;
  question: string;
  auditFocus: string;
  difficulty?: VivaDifficulty;
  riskSignal:
    | "red_zone"
    | "discrepancy"
    | "flagged_evidence"
    | "verification"
    | "invisible_work";
  linkedContributionIds: string[];
  expectedEvidenceHint: string;
}

export interface StudentVivaResponse {
  mode: "student_practice";
  provider: "gemini" | "deterministic";
  generatedAt: string;
  studentId: string;
  studentName: string;
  questions: StudentPracticeQuestion[];
}

export interface TeacherVivaResponse {
  mode: "teacher_audit";
  provider: "gemini" | "deterministic";
  generatedAt: string;
  studentAssessments: {
    memberId: string;
    memberName: string;
    riskSummary: string;
    questions: TeacherAuditQuestion[];
  }[];
}

/** Future contracts for Developer 3 — Persisted AI Viva. */
export interface VivaSession {
  id: string;
  projectId: string;
  facultyId: string;
  title: string;
  status: "planned" | "in_progress" | "completed";
  scheduledAt?: string | null;
  createdAt: string;
}

export interface PersistedVivaQuestion {
  id: string;
  sessionId: string;
  projectId: string;
  targetMemberId: string;
  prompt: string;
  domain: string;
  difficulty: VivaDifficulty;
  linkedContributionIds: string[];
  status: VivaQuestionStatus;
  editedBy?: string | null;
  provider: "gemini" | "deterministic" | "faculty";
  createdAt: string;
  updatedAt: string;
}

export interface VivaObservation {
  id: string;
  sessionId: string;
  studentId: string;
  facultyId: string;
  questionId?: string | null;
  notes: string;
  clarityRating?: 1 | 2 | 3 | 4 | 5 | null;
  createdAt: string;
}
