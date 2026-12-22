/**
 * Shared contracts and interactive Project DNA graph types.
 * Preserves existing Developer 2 foundation types alongside rich dependency provenance.
 */

export type TaskStatus = "todo" | "in_progress" | "blocked" | "completed";

export interface ProjectMilestone {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  dueDate?: string | null;
  createdBy: string;
  createdAt: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  milestoneId?: string | null;
  title: string;
  description?: string;
  domain: string;
  assigneeIds: string[];
  status: TaskStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type DependencyEdgeType =
  | "depends_on"
  | "blocks"
  | "informs"
  | "validates"
  | "derived_from"
  | "informed"
  | "enabled"
  | "tested"
  | "identified"
  | "resolved"
  | "validated"
  | "co_created"
  | "replaced"
  | "influenced_decision";

export type DnaNodeCategory =
  | "contribution"
  | "research"
  | "task"
  | "experiment"
  | "defect"
  | "implementation"
  | "test"
  | "documentation"
  | "milestone"
  | "outcome";

export type DnaEdgeStatus = "confirmed" | "proposed";

export interface DnaSupportingEvidence {
  id?: string;
  title: string;
  url: string | null;
  typeLabel: string;
  isDemoArtifact?: boolean;
}

export interface DnaEdgeProvenance {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationType: DependencyEdgeType;
  creator: string;
  explanation: string;
  supportingEvidence: string;
  supportingUrl?: string | null;
  status: DnaEdgeStatus;
  createdAt: string;
}

export interface DnaRichNode {
  id: string;
  category: DnaNodeCategory;
  title: string;
  contributor: string;
  contributorId?: string;
  relatedContributors: string[];
  domain: string;
  milestoneId: string;
  milestoneTitle: string;
  linkedTask?: string;
  originalSource: string;
  description: string;
  verificationStatus: "verified" | "open" | "flagged" | "proposed";
  supportingEvidence: DnaSupportingEvidence[];
  createdAt: string;
}

export interface DnaRichGraph {
  projectId: string;
  projectName: string;
  nodes: DnaRichNode[];
  edges: DnaEdgeProvenance[];
  milestones: { id: string; title: string }[];
}

export interface DependencyEdge {
  id: string;
  projectId: string;
  sourceType: "member" | "contribution" | "task" | "milestone";
  sourceId: string;
  targetType: "member" | "contribution" | "task" | "milestone";
  targetId: string;
  edgeType: DependencyEdgeType;
  rationale?: string | null;
  createdBy: string;
  createdAt: string;
}

export interface DnaNode {
  id: string;
  kind: "member" | "contribution" | "task" | "milestone";
  label: string;
  domain?: string;
  ownerId?: string;
  evidenceUrl?: string | null;
  downstreamCount?: number;
}

export interface DownstreamImpactSummary {
  contributionId: string;
  directDependentCount: number;
  transitiveDependentCount: number;
  impactedTaskIds: string[];
  impactedMilestoneIds: string[];
  explanation: string;
}

export interface DnaGraphSnapshot {
  projectId: string;
  nodes: DnaNode[];
  edges: DependencyEdge[];
  impactSummaries: DownstreamImpactSummary[];
}
