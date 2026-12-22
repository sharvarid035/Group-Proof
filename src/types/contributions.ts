export type EvidenceType =
  | "github_pr"
  | "github_commit"
  | "document_slide"
  | "doc_citation"
  | "design_link"
  | "hardware_observation"
  | "bug_report"
  | "video_demo"
  | "offline_research"
  | "unsuccessful_experiment"
  | "debugging_session"
  | "mentoring_unblocking"
  | "shared_problem_solving";

export const EVIDENCE_TYPE_META: Record<
  EvidenceType,
  {
    label: string;
    shortLabel: string;
    isInvisibleWork: boolean;
    description: string;
  }
> = {
  github_pr: {
    label: "GitHub PR / Commit",
    shortLabel: "GitHub PR",
    isInvisibleWork: false,
    description: "Code commit, pull request, or repository branch link",
  },
  github_commit: {
    label: "GitHub Repository / Commit",
    shortLabel: "GitHub",
    isInvisibleWork: false,
    description: "Source repository, commit history, or pipeline codebase link",
  },
  document_slide: {
    label: "Document / Slide Deck",
    shortLabel: "Doc / Slides",
    isInvisibleWork: false,
    description: "Design spec, report, literature review, or presentation deck",
  },
  doc_citation: {
    label: "Word Document / Citation (.DOCX)",
    shortLabel: ".DOCX",
    isInvisibleWork: false,
    description: "Downloadable Word report, policy brief, or research notes",
  },
  design_link: {
    label: "Design Deck & Wireframes",
    shortLabel: "Canva",
    isInvisibleWork: false,
    description: "Visual architecture deck, UI wireframes, or design board link",
  },
  hardware_observation: {
    label: "Hardware / IoT Observation",
    shortLabel: "Hardware / IoT",
    isInvisibleWork: false,
    description: "Breadboard wiring photo, bench test log, or sensor observation",
  },
  bug_report: {
    label: "Bug Report / Test Case",
    shortLabel: "Bug / Test",
    isInvisibleWork: false,
    description: "QA test run, issue reproduction, or edge-case validation",
  },
  video_demo: {
    label: "Video / Demo Link",
    shortLabel: "Video / Demo",
    isInvisibleWork: false,
    description: "Walkthrough recording, prototype demo, or hardware clip",
  },
  offline_research: {
    label: "Offline / Research Note",
    shortLabel: "Research Note",
    isInvisibleWork: true,
    description: "Paper synthesis, whiteboard design, or offline experiment notes",
  },
  unsuccessful_experiment: {
    label: "Unsuccessful Experiment",
    shortLabel: "Failed Experiment",
    isInvisibleWork: true,
    description: "Dead-end approach or benchmark that prevented wasted effort",
  },
  debugging_session: {
    label: "Debugging Session",
    shortLabel: "Debugging",
    isInvisibleWork: true,
    description: "Root-cause investigation, log tracing, or environment fix",
  },
  mentoring_unblocking: {
    label: "Mentoring / Unblocking",
    shortLabel: "Mentoring",
    isInvisibleWork: true,
    description: "Helping teammates resolve blockers or understand architecture",
  },
  shared_problem_solving: {
    label: "Shared Problem-Solving",
    shortLabel: "Pair Session",
    isInvisibleWork: true,
    description: "Joint troubleshooting, design review, or collaborative sprint",
  },
};

export interface PeerConfirmation {
  id: string;
  contributionId: string;
  userId: string;
  userName: string;
  status: "confirm" | "flag";
  note?: string | null;
  isConfidential?: boolean;
  createdAt: string;
}

export interface CoContributorRef {
  userId: string;
  userName: string;
}

export interface ContributionAiClassification {
  suggestedDomain: string;
  suggestedEvidenceType: EvidenceType;
  confidence: number;
  rationale: string;
  provider: "gemini" | "deterministic";
}

export interface Contribution {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  title: string;
  description: string;
  domain: string;
  evidenceType: EvidenceType;
  evidenceUrl?: string | null;
  isInvisibleWork: boolean;
  coContributors: CoContributorRef[];
  aiClassification?: ContributionAiClassification | null;
  confirmations: PeerConfirmation[];
  createdAt: string;
}

/** Future contract for Developer 1 (Contribution Intelligence). */
export interface EvidenceArtifact {
  id: string;
  contributionId: string;
  kind: "github_commit" | "github_pr" | "url" | "file_metadata" | "note";
  externalId?: string | null;
  url?: string | null;
  contentHash?: string | null;
  fetchedAt: string;
  metadata?: Record<string, string | number | boolean | null>;
}

/** Future contract for Developer 1 (Faculty Verification). */
export interface FacultyVerification {
  id: string;
  contributionId: string;
  facultyId: string;
  status: "verified" | "needs_evidence" | "disputed";
  note?: string | null;
  verifiedAt: string;
}

/** Future contract for Developer 1 (Duplicate Evidence Detection). */
export interface DuplicateCandidate {
  contributionId: string;
  matchedContributionId: string;
  reason: "exact_url" | "normalized_url" | "title_similarity" | "artifact_hash";
  score: number;
}
