import type {
  Contribution,
  DependencyEdgeType,
  DnaEdgeProvenance,
  DnaNodeCategory,
  DnaRichGraph,
  DnaRichNode,
  Project,
  ProjectMember,
} from "@/types/domain";
import { EVIDENCE_TYPE_META } from "@/types/contributions";
import { deriveProofDetails } from "@/lib/domain/proofMetadata";

export const DNA_CATEGORY_META: Record<
  DnaNodeCategory,
  { label: string; colorClass: string; dotColor: string }
> = {
  research: {
    label: "Research",
    colorClass: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/35",
    dotColor: "#10b981",
  },
  task: {
    label: "Task",
    colorClass: "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/30",
    dotColor: "#64748b",
  },
  contribution: {
    label: "Contribution",
    colorClass: "bg-sky-500/12 text-sky-800 dark:text-sky-300 border-sky-500/35",
    dotColor: "#0284c7",
  },
  experiment: {
    label: "Experiment",
    colorClass: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35",
    dotColor: "#d97706",
  },
  defect: {
    label: "Defect",
    colorClass: "bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/35",
    dotColor: "#e11d48",
  },
  implementation: {
    label: "Implementation",
    colorClass: "bg-teal-500/12 text-teal-800 dark:text-teal-300 border-teal-500/35",
    dotColor: "#0d9488",
  },
  test: {
    label: "Test",
    colorClass: "bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border-cyan-500/35",
    dotColor: "#0891b2",
  },
  documentation: {
    label: "Documentation",
    colorClass: "bg-indigo-500/12 text-indigo-800 dark:text-indigo-300 border-indigo-500/35",
    dotColor: "#6366f1",
  },
  milestone: {
    label: "Milestone",
    colorClass: "bg-violet-500/12 text-violet-800 dark:text-violet-300 border-violet-500/35",
    dotColor: "#7c3aed",
  },
  outcome: {
    label: "Outcome",
    colorClass: "bg-emerald-600/15 text-emerald-900 dark:text-emerald-200 border-emerald-600/40",
    dotColor: "#059669",
  },
};

export const DNA_RELATION_LABELS: Record<DependencyEdgeType, string> = {
  informed: "informed",
  enabled: "enabled",
  depends_on: "depends_on",
  tested: "tested",
  identified: "identified",
  resolved: "resolved",
  validated: "validated",
  co_created: "co_created",
  replaced: "replaced",
  influenced_decision: "influenced_decision",
  blocks: "blocks",
  informs: "informs",
  validates: "validates",
  derived_from: "derived_from",
};

function inferCategoryFromContribution(c: Contribution): DnaNodeCategory {
  if (c.evidenceType === "doc_citation" || c.evidenceType === "offline_research") {
    return "research";
  }
  if (c.evidenceType === "unsuccessful_experiment") return "experiment";
  if (c.evidenceType === "debugging_session" || c.evidenceType === "bug_report") {
    return "defect";
  }
  if (c.evidenceType === "hardware_observation") return "test";
  if (c.evidenceType === "design_link" || c.evidenceType === "document_slide") {
    return "documentation";
  }
  if (c.evidenceType === "github_commit" || c.evidenceType === "github_pr") {
    return "contribution";
  }
  return "implementation";
}

function findByUrlFragment(
  contributions: Contribution[],
  fragment: string
): Contribution | undefined {
  return contributions.find((c) =>
    (c.evidenceUrl ?? "").toLowerCase().includes(fragment.toLowerCase())
  );
}

/**
 * Builds an interactive Project DNA dependency graph from live project & contribution state.
 * For `prj_demo_campus_showcase`, links all 4 verified demo artifacts into a complete
 * 10-node cross-role lineage graph without mutating existing proof records.
 */
export function buildProjectDnaGraph(input: {
  project: Pick<Project, "id" | "name" | "domains" | "createdAt">;
  members: ProjectMember[];
  contributions: Contribution[];
}): DnaRichGraph {
  const { project, members, contributions } = input;
  const sorted = [...contributions].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );

  const docContrib = findByUrlFragment(sorted, "energy-management-in-india.docx");
  const repoContrib = findByUrlFragment(sorted, "DataScience_cybercrime");
  const hwContrib = findByUrlFragment(sorted, "iot-hardware-prototype");
  const canvaContrib = findByUrlFragment(sorted, "canva.link");

  const isShowcaseChain =
    project.id === "prj_demo_campus_showcase" ||
    Boolean(docContrib && repoContrib && hwContrib && canvaContrib);

  if (isShowcaseChain && docContrib && repoContrib && hwContrib && canvaContrib) {
    const aarav =
      members.find((m) => m.userName.includes("Aarav"))?.userName ?? repoContrib.authorName;
    const riya =
      members.find((m) => m.userName.includes("Riya"))?.userName ?? docContrib.authorName;
    const kabir =
      members.find((m) => m.userName.includes("Kabir"))?.userName ?? "Kabir Sharma";
    const rohan =
      members.find((m) => m.userName.includes("Rohan"))?.userName ?? "Rohan Kulkarni";

    const milestones = [
      { id: "ms_discovery", title: "M1 · Policy & Pipeline Design" },
      { id: "ms_hardware", title: "M2 · Circuit Verification & Bench Test" },
      { id: "ms_showcase", title: "M3 · Demo & Architecture Sign-Off" },
    ];

    const nodes: DnaRichNode[] = [
      {
        id: "dna_research_bee",
        category: "research",
        title: docContrib.title,
        contributor: docContrib.authorName,
        contributorId: docContrib.authorId,
        relatedContributors: [aarav],
        domain: docContrib.domain,
        milestoneId: "ms_discovery",
        milestoneTitle: milestones[0].title,
        linkedTask: "T1.1 · Indian Grid Policy & BEE Standards Synthesis",
        originalSource: "Evidence Feed · .DOCX Citation",
        description: docContrib.description,
        verificationStatus: "verified",
        supportingEvidence: [
          {
            id: docContrib.id,
            title: docContrib.title,
            url: docContrib.evidenceUrl ?? null,
            typeLabel: ".DOCX",
            isDemoArtifact: true,
          },
        ],
        createdAt: docContrib.createdAt,
      },
      {
        id: "dna_task_thresholds",
        category: "task",
        title: "Define Smart-Meter Anomaly & Demand Control Spec",
        contributor: riya,
        relatedContributors: [aarav, kabir],
        domain: "Research",
        milestoneId: "ms_discovery",
        milestoneTitle: milestones[0].title,
        linkedTask: "T1.2 · Anomaly Thresholds & IoT Telemetry Spec",
        originalSource: "Project Plan · Derived from BEE/PAT Notes",
        description:
          "Translated BEE Standards & Labeling guidelines and IoT demand-side control metrics into engineering pipeline thresholds.",
        verificationStatus: "verified",
        supportingEvidence: [
          {
            id: docContrib.id,
            title: "Reference Spec: BEE, PAT/CCTS & Grid Notes",
            url: docContrib.evidenceUrl ?? null,
            typeLabel: ".DOCX",
            isDemoArtifact: true,
          },
        ],
        createdAt: docContrib.createdAt,
      },
      {
        id: "dna_contrib_repo",
        category: "contribution",
        title: repoContrib.title,
        contributor: repoContrib.authorName,
        contributorId: repoContrib.authorId,
        relatedContributors: repoContrib.coContributors.map((c) => c.userName),
        domain: repoContrib.domain,
        milestoneId: "ms_discovery",
        milestoneTitle: milestones[0].title,
        linkedTask: "T2.1 · Data Preprocessing & Analytical Pipeline",
        originalSource: "Evidence Feed · GitHub Repository",
        description: repoContrib.description,
        verificationStatus: "verified",
        supportingEvidence: [
          {
            id: repoContrib.id,
            title: "sharvarid035/DataScience_cybercrime",
            url: repoContrib.evidenceUrl ?? null,
            typeLabel: "GitHub",
            isDemoArtifact: true,
          },
        ],
        createdAt: repoContrib.createdAt,
      },
      {
        id: "dna_experiment_telemetry",
        category: "experiment",
        title: "Simulated Load Burst & Polling Cadence Trial",
        contributor: kabir,
        relatedContributors: [aarav, riya],
        domain: "Coding",
        milestoneId: "ms_discovery",
        milestoneTitle: milestones[0].title,
        linkedTask: "T2.2 · Telemetry Interval Stress Trial",
        originalSource: "Co-Contributor Pipeline Verification",
        description:
          "Benchmarked simulated anomaly burst rates against threshold alert windows before migrating indicator signals onto physical hardware.",
        verificationStatus: "verified",
        supportingEvidence: [
          {
            id: repoContrib.id,
            title: "Pipeline Repo Analysis Scripts",
            url: repoContrib.evidenceUrl ?? null,
            typeLabel: "GitHub",
            isDemoArtifact: true,
          },
        ],
        createdAt: repoContrib.createdAt,
      },
      {
        id: "dna_defect_polarity",
        category: "defect",
        title: "9V Rail Current Spike & LED Indicator Bleed Defect",
        contributor: rohan,
        relatedContributors: [aarav],
        domain: "Testing",
        milestoneId: "ms_hardware",
        milestoneTitle: milestones[1].title,
        linkedTask: "T3.1 · Breadboard Power & Signal Isolation",
        originalSource: "Bench Inspection · Hardware Observation",
        description:
          "Initial breadboard rail check detected excessive LED draw on shared signal lines without series resistor and decoupling capacitor isolation.",
        verificationStatus: "open",
        supportingEvidence: [
          {
            id: hwContrib.id,
            title: "Breadboard LED Circuit Photo",
            url: hwContrib.evidenceUrl ?? null,
            typeLabel: "Hardware / IoT",
            isDemoArtifact: true,
          },
        ],
        createdAt: hwContrib.createdAt,
      },
      {
        id: "dna_impl_circuit",
        category: "implementation",
        title: "Multi-LED Resistor & Capacitor Routing on 9V Rail",
        contributor: aarav,
        relatedContributors: [rohan, kabir],
        domain: "Testing",
        milestoneId: "ms_hardware",
        milestoneTitle: milestones[1].title,
        linkedTask: "T3.2 · Hardware Indicator Circuit Fix",
        originalSource: "Bench Revision · Pre-Enclosure Wiring",
        description:
          "Added current-limiting resistors, decoupling capacitor, and color-coded jumper routing across the 9V breadboard rail.",
        verificationStatus: "verified",
        supportingEvidence: [
          {
            id: hwContrib.id,
            title: "Updated Breadboard Wiring Setup",
            url: hwContrib.evidenceUrl ?? null,
            typeLabel: "Hardware / IoT",
            isDemoArtifact: true,
          },
        ],
        createdAt: hwContrib.createdAt,
      },
      {
        id: "dna_test_bench",
        category: "test",
        title: hwContrib.title,
        contributor: hwContrib.authorName,
        contributorId: hwContrib.authorId,
        relatedContributors: [rohan],
        domain: hwContrib.domain,
        milestoneId: "ms_hardware",
        milestoneTitle: milestones[1].title,
        linkedTask: "T3.3 · Signal & Indicator Continuity Sign-Off",
        originalSource: "Evidence Feed · Hardware / IoT Observation",
        description: hwContrib.description,
        verificationStatus: "verified",
        supportingEvidence: [
          {
            id: hwContrib.id,
            title: hwContrib.title,
            url: hwContrib.evidenceUrl ?? null,
            typeLabel: "Hardware / IoT",
            isDemoArtifact: true,
          },
        ],
        createdAt: hwContrib.createdAt,
      },
      {
        id: "dna_doc_canva",
        category: "documentation",
        title: canvaContrib.title,
        contributor: canvaContrib.authorName,
        contributorId: canvaContrib.authorId,
        relatedContributors: [riya, kabir],
        domain: canvaContrib.domain,
        milestoneId: "ms_showcase",
        milestoneTitle: milestones[2].title,
        linkedTask: "T4.1 · Architecture Visuals & Viva Deck",
        originalSource: "Evidence Feed · Canva Design Link",
        description: canvaContrib.description,
        verificationStatus: "verified",
        supportingEvidence: [
          {
            id: canvaContrib.id,
            title: canvaContrib.title,
            url: canvaContrib.evidenceUrl ?? null,
            typeLabel: "Canva",
            isDemoArtifact: true,
          },
        ],
        createdAt: canvaContrib.createdAt,
      },
      {
        id: "dna_milestone_signoff",
        category: "milestone",
        title: "Integrated Hardware, Code & Policy Review Milestone",
        contributor: riya,
        relatedContributors: [aarav, kabir, rohan],
        domain: "Documentation",
        milestoneId: "ms_showcase",
        milestoneTitle: milestones[2].title,
        linkedTask: "M3 · Faculty Walkthrough Readiness",
        originalSource: "Project Milestone Gate",
        description:
          "Consolidates verified GitHub pipeline code, physical 9V breadboard test proof, BEE/PAT research notes, and Canva defense slides.",
        verificationStatus: "verified",
        supportingEvidence: [
          {
            id: canvaContrib.id,
            title: "Canva Architecture Deck",
            url: canvaContrib.evidenceUrl ?? null,
            typeLabel: "Canva",
            isDemoArtifact: true,
          },
          {
            id: hwContrib.id,
            title: "Breadboard Bench Test Photo",
            url: hwContrib.evidenceUrl ?? null,
            typeLabel: "Hardware / IoT",
            isDemoArtifact: true,
          },
        ],
        createdAt: canvaContrib.createdAt,
      },
      {
        id: "dna_outcome_demo",
        category: "outcome",
        title: "Smart Campus Energy Monitor Demo Readiness",
        contributor: aarav,
        relatedContributors: [riya, kabir, rohan],
        domain: "Testing",
        milestoneId: "ms_showcase",
        milestoneTitle: milestones[2].title,
        linkedTask: "Final Deliverable · End-to-End Viva Defense",
        originalSource: "Project Outcome Summary",
        description:
          "Ready-to-inspect project package linking real software pipelines, Indian grid policy citations, breadboard hardware proof, and Canva deck.",
        verificationStatus: "proposed",
        supportingEvidence: [
          {
            id: repoContrib.id,
            title: "GitHub Repository",
            url: repoContrib.evidenceUrl ?? null,
            typeLabel: "GitHub",
            isDemoArtifact: true,
          },
          {
            id: docContrib.id,
            title: "BEE / PAT / CCTS Notes (.DOCX)",
            url: docContrib.evidenceUrl ?? null,
            typeLabel: ".DOCX",
            isDemoArtifact: true,
          },
          {
            id: hwContrib.id,
            title: "Breadboard Bench Photo",
            url: hwContrib.evidenceUrl ?? null,
            typeLabel: "Hardware / IoT",
            isDemoArtifact: true,
          },
          {
            id: canvaContrib.id,
            title: "Canva Visual Deck",
            url: canvaContrib.evidenceUrl ?? null,
            typeLabel: "Canva",
            isDemoArtifact: true,
          },
        ],
        createdAt: canvaContrib.createdAt,
      },
    ];

    const edges: DnaEdgeProvenance[] = [
      {
        id: "edge_1",
        sourceNodeId: "dna_research_bee",
        targetNodeId: "dna_task_thresholds",
        relationType: "informed",
        creator: riya,
        explanation:
          "BEE Standards & Labeling (21 categories) and PAT/CCTS metrics defined the threshold targets.",
        supportingEvidence: docContrib.title,
        supportingUrl: docContrib.evidenceUrl,
        status: "confirmed",
        createdAt: docContrib.createdAt,
      },
      {
        id: "edge_2",
        sourceNodeId: "dna_task_thresholds",
        targetNodeId: "dna_contrib_repo",
        relationType: "enabled",
        creator: aarav,
        explanation:
          "Threshold spec guided ingestion schema and analysis script setup inside sharvarid035/DataScience_cybercrime.",
        supportingEvidence: repoContrib.title,
        supportingUrl: repoContrib.evidenceUrl,
        status: "confirmed",
        createdAt: repoContrib.createdAt,
      },
      {
        id: "edge_3",
        sourceNodeId: "dna_contrib_repo",
        targetNodeId: "dna_experiment_telemetry",
        relationType: "co_created",
        creator: kabir,
        explanation:
          "Aarav and Kabir paired on pipeline stress bursts using the DataScience_cybercrime analysis workflow.",
        supportingEvidence: repoContrib.title,
        supportingUrl: repoContrib.evidenceUrl,
        status: "confirmed",
        createdAt: repoContrib.createdAt,
      },
      {
        id: "edge_4",
        sourceNodeId: "dna_research_bee",
        targetNodeId: "dna_experiment_telemetry",
        relationType: "influenced_decision",
        creator: riya,
        explanation:
          "Renewable integration bottlenecks and smart-meter intervals shaped burst simulation timing.",
        supportingEvidence: docContrib.title,
        supportingUrl: docContrib.evidenceUrl,
        status: "confirmed",
        createdAt: docContrib.createdAt,
      },
      {
        id: "edge_5",
        sourceNodeId: "dna_experiment_telemetry",
        targetNodeId: "dna_defect_polarity",
        relationType: "identified",
        creator: rohan,
        explanation:
          "High-frequency alert bursts exposed shared-line LED draw instability on the 9V breadboard rail.",
        supportingEvidence: hwContrib.title,
        supportingUrl: hwContrib.evidenceUrl,
        status: "confirmed",
        createdAt: hwContrib.createdAt,
      },
      {
        id: "edge_6",
        sourceNodeId: "dna_defect_polarity",
        targetNodeId: "dna_impl_circuit",
        relationType: "resolved",
        creator: aarav,
        explanation:
          "Added series resistors and decoupling capacitor to stabilize multi-LED status indicators.",
        supportingEvidence: hwContrib.title,
        supportingUrl: hwContrib.evidenceUrl,
        status: "confirmed",
        createdAt: hwContrib.createdAt,
      },
      {
        id: "edge_7",
        sourceNodeId: "dna_experiment_telemetry",
        targetNodeId: "dna_impl_circuit",
        relationType: "replaced",
        creator: kabir,
        explanation:
          "Replaced software-only indicator mockups with physical 9V breadboard signal routing.",
        supportingEvidence: hwContrib.title,
        supportingUrl: hwContrib.evidenceUrl,
        status: "proposed",
        createdAt: hwContrib.createdAt,
      },
      {
        id: "edge_8",
        sourceNodeId: "dna_impl_circuit",
        targetNodeId: "dna_test_bench",
        relationType: "tested",
        creator: aarav,
        explanation:
          "Verified every LED indicator branch and jumper connection under live 9V battery power.",
        supportingEvidence: hwContrib.title,
        supportingUrl: hwContrib.evidenceUrl,
        status: "confirmed",
        createdAt: hwContrib.createdAt,
      },
      {
        id: "edge_9",
        sourceNodeId: "dna_contrib_repo",
        targetNodeId: "dna_doc_canva",
        relationType: "depends_on",
        creator: aarav,
        explanation:
          "Architecture diagrams and pipeline metrics in Canva deck reflect the finalized repository modules.",
        supportingEvidence: canvaContrib.title,
        supportingUrl: canvaContrib.evidenceUrl,
        status: "confirmed",
        createdAt: canvaContrib.createdAt,
      },
      {
        id: "edge_10",
        sourceNodeId: "dna_test_bench",
        targetNodeId: "dna_milestone_signoff",
        relationType: "validated",
        creator: riya,
        explanation:
          "Breadboard LED & sensor bench continuity proof cleared the M2/M3 hardware verification gate.",
        supportingEvidence: hwContrib.title,
        supportingUrl: hwContrib.evidenceUrl,
        status: "confirmed",
        createdAt: canvaContrib.createdAt,
      },
      {
        id: "edge_11",
        sourceNodeId: "dna_doc_canva",
        targetNodeId: "dna_milestone_signoff",
        relationType: "enabled",
        creator: aarav,
        explanation:
          "Completed Canva visual deck packaged the architecture story for milestone sign-off.",
        supportingEvidence: canvaContrib.title,
        supportingUrl: canvaContrib.evidenceUrl,
        status: "confirmed",
        createdAt: canvaContrib.createdAt,
      },
      {
        id: "edge_12",
        sourceNodeId: "dna_milestone_signoff",
        targetNodeId: "dna_outcome_demo",
        relationType: "enabled",
        creator: aarav,
        explanation:
          "Proposed final faculty viva defense readiness pending live walkthrough confirmation.",
        supportingEvidence: "All 4 Verified Demo Artifacts",
        supportingUrl: canvaContrib.evidenceUrl,
        status: "proposed",
        createdAt: canvaContrib.createdAt,
      },
    ];

    return {
      projectId: project.id,
      projectName: project.name,
      nodes,
      edges,
      milestones,
    };
  }

  // Generic dynamic DAG fallback for any other project (derived strictly from existing contributions)
  const milestones = [
    { id: "ms_build", title: "M1 · Core Evidence & Exploration" },
    { id: "ms_review", title: "M2 · Verification & Review" },
  ];

  const nodes: DnaRichNode[] = sorted.map((c, idx) => {
    const proof = deriveProofDetails(c);
    const hasFlags = c.confirmations.some((r) => r.status === "flag");
    const hasConfirms = c.confirmations.some((r) => r.status === "confirm");
    const isLaterHalf = idx >= Math.ceil(sorted.length / 2);

    return {
      id: `dna_c_${c.id}`,
      category: inferCategoryFromContribution(c),
      title: c.title,
      contributor: c.authorName,
      contributorId: c.authorId,
      relatedContributors: c.coContributors.map((cc) => cc.userName),
      domain: c.domain,
      milestoneId: isLaterHalf ? "ms_review" : "ms_build",
      milestoneTitle: isLaterHalf ? milestones[1].title : milestones[0].title,
      linkedTask: `${c.domain} Workstream`,
      originalSource: `Evidence Feed · ${EVIDENCE_TYPE_META[c.evidenceType]?.shortLabel ?? c.evidenceType}`,
      description: c.description,
      verificationStatus: hasFlags
        ? "flagged"
        : hasConfirms
        ? "verified"
        : "open",
      supportingEvidence: [
        {
          id: c.id,
          title: c.title,
          url: proof.safeUrl,
          typeLabel: proof.badgeLabel,
          isDemoArtifact: proof.isDemoArtifact,
        },
      ],
      createdAt: c.createdAt,
    };
  });

  const edges: DnaEdgeProvenance[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    const currContrib = sorted[i];
    const isCo = currContrib.coContributors.length > 0;
    let relationType: DependencyEdgeType = "enabled";
    if (isCo) relationType = "co_created";
    else if (prev.category === "research") relationType = "informed";
    else if (curr.category === "test") relationType = "tested";
    else if (curr.category === "documentation") relationType = "depends_on";

    edges.push({
      id: `edge_auto_${i}`,
      sourceNodeId: prev.id,
      targetNodeId: curr.id,
      relationType,
      creator: curr.contributor,
      explanation: `${prev.title} progressed into ${curr.title} within ${curr.domain}.`,
      supportingEvidence: curr.supportingEvidence[0]?.title ?? curr.title,
      supportingUrl: curr.supportingEvidence[0]?.url ?? null,
      status: curr.verificationStatus === "verified" ? "confirmed" : "proposed",
      createdAt: curr.createdAt,
    });
  }

  return {
    projectId: project.id,
    projectName: project.name,
    nodes,
    edges,
    milestones,
  };
}

/**
 * Computes clean left-to-right topological column & row coordinates for the SVG/HTML DAG.
 */
export function computeDnaNodePositions(
  nodes: DnaRichNode[],
  edges: DnaEdgeProvenance[]
): Record<string, { x: number; y: number; col: number }> {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const incoming = new Map<string, string[]>();
  for (const n of nodes) incoming.set(n.id, []);
  for (const e of edges) {
    if (nodeIds.has(e.sourceNodeId) && nodeIds.has(e.targetNodeId)) {
      incoming.get(e.targetNodeId)!.push(e.sourceNodeId);
    }
  }

  const colMap = new Map<string, number>();
  const visiting = new Set<string>();

  const getCol = (id: string): number => {
    if (colMap.has(id)) return colMap.get(id)!;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const preds = incoming.get(id) ?? [];
    const col =
      preds.length === 0
        ? 0
        : Math.max(...preds.map((p) => getCol(p))) + 1;
    visiting.delete(id);
    colMap.set(id, col);
    return col;
  };

  for (const n of nodes) getCol(n.id);

  const byCol = new Map<number, DnaRichNode[]>();
  for (const n of nodes) {
    const c = colMap.get(n.id) ?? 0;
    const list = byCol.get(c) ?? [];
    list.push(n);
    byCol.set(c, list);
  }

  const colWidth = 280;
  const rowHeight = 148;
  const maxRows = Math.max(1, ...Array.from(byCol.values()).map((l) => l.length));
  const positions: Record<string, { x: number; y: number; col: number }> = {};

  for (const [col, list] of byCol.entries()) {
    const totalColH = (list.length - 1) * rowHeight;
    const offsetY = ((maxRows - 1) * rowHeight - totalColH) / 2;
    list.forEach((node, rowIdx) => {
      positions[node.id] = {
        x: 40 + col * colWidth,
        y: 44 + offsetY + rowIdx * rowHeight,
        col,
      };
    });
  }

  return positions;
}

export function getRelatedLineageIds(
  startNodeId: string,
  edges: DnaEdgeProvenance[],
  direction: "upstream" | "downstream"
): { nodeIds: Set<string>; edgeIds: Set<string> } {
  const nodeIds = new Set<string>([startNodeId]);
  const edgeIds = new Set<string>();
  const queue = [startNodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const e of edges) {
      if (direction === "upstream" && e.targetNodeId === current) {
        edgeIds.add(e.id);
        if (!nodeIds.has(e.sourceNodeId)) {
          nodeIds.add(e.sourceNodeId);
          queue.push(e.sourceNodeId);
        }
      } else if (direction === "downstream" && e.sourceNodeId === current) {
        edgeIds.add(e.id);
        if (!nodeIds.has(e.targetNodeId)) {
          nodeIds.add(e.targetNodeId);
          queue.push(e.targetNodeId);
        }
      }
    }
  }

  return { nodeIds, edgeIds };
}
