export type RedZoneType = "overload" | "inactivity" | "dropoff";
export type RedZoneSeverity = "high" | "medium";

export interface RedZoneAlert {
  id: string;
  type: RedZoneType;
  severity: RedZoneSeverity;
  title: string;
  description: string;
  affectedMemberId?: string;
  affectedMemberName?: string;
  metricValue?: string;
}

/** Credit weighting formula used across contribution breakdowns (see DECISIONS.md D008). */
export const CONTRIBUTION_WEIGHTS = {
  author: 1.0,
  coContributor: 0.5,
} as const;

export interface DomainScore {
  domain: string;
  authoredCount: number;
  coContributedCount: number;
  weightedScore: number;
  contributionIds: string[];
}

export interface WeeklyActivityPoint {
  weekKey: string;
  weekLabel: string;
  startDate: string;
  count: number;
}

export interface MemberAnalytics {
  userId: string;
  userName: string;
  userEmail: string;
  assignedDomains: string[];
  authoredCount: number;
  coContributedCount: number;
  invisibleWorkCount: number;
  confirmedCount: number;
  flaggedCount: number;
  weightedTotal: number;
  /** Share of authored-only contributions (used by existing >60% overload rule). */
  sharePercentage: number;
  /** Share of weighted credits (1.0 author + 0.5 co-contributor). */
  weightedSharePercentage: number;
  domainScores: DomainScore[];
  weeklyTimeline: WeeklyActivityPoint[];
  cadenceLabel:
    | "Steady Cadence"
    | "Last-Minute Spike"
    | "Early Drop-off"
    | "Low Activity";
}

export interface ProjectAnalytics {
  totalContributions: number;
  totalWeightedCredits: number;
  totalInvisibleWork: number;
  totalConfirmed: number;
  totalFlagged: number;
  projectWeeklyTimeline: WeeklyActivityPoint[];
  members: MemberAnalytics[];
  redZones: RedZoneAlert[];
}

/** Future contracts for Developer 4 — Red Zone & Faculty Assessment. */
export interface RedZoneConfig {
  projectId: string;
  overloadThresholdRatio: number; // default 0.60
  inactivityDays: number; // default 14
  dropoffPriorMinLogs: number; // default 2
  useWeightedShare: boolean; // default false until team approves switch
}

export interface ApprovedAbsence {
  id: string;
  projectId: string;
  memberId: string;
  startDate: string;
  endDate: string;
  reason: string;
  approvedBy: string;
  createdAt: string;
}

export interface RedZoneIntervention {
  id: string;
  projectId: string;
  alertId: string;
  facultyId: string;
  status: "acknowledged" | "monitoring" | "resolved" | "dismissed";
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssessmentRubricCriterion {
  id: string;
  projectId: string;
  title: string;
  maxScore: number;
  weight: number;
}

export interface IndividualAssessment {
  id: string;
  projectId: string;
  studentId: string;
  facultyId: string;
  scoresByCriterion: Record<string, number>;
  finalScore?: number | null;
  comments: string;
  linkedContributionIds: string[];
  updatedAt: string;
}
