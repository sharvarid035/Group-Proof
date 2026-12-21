/**
 * Shared contracts for Developer 2 — Project DNA.
 * No UI or persistence implementation belongs in this foundation phase.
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
  | "derived_from";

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
