"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  Download,
  ExternalLink,
  Filter,
  GitCommitHorizontal,
  GitFork,
  Layers,
  Maximize2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  Contribution,
  DependencyEdgeType,
  DnaEdgeProvenance,
  DnaRichNode,
  Project,
  ProjectMember,
} from "@/types/domain";
import {
  DNA_CATEGORY_META,
  DNA_RELATION_LABELS,
  buildProjectDnaGraph,
  computeDnaNodePositions,
  getRelatedLineageIds,
} from "@/lib/domain/projectDna";
import { isSafeEvidenceReference } from "@/lib/security/validation";

const NODE_WIDTH = 228;
const NODE_HEIGHT = 108;

const RELATION_TYPES: DependencyEdgeType[] = [
  "informed",
  "enabled",
  "depends_on",
  "tested",
  "identified",
  "resolved",
  "validated",
  "co_created",
  "replaced",
  "influenced_decision",
];

type SelectionMode = "inspect" | "upstream" | "downstream";

interface ProjectDnaPanelProps {
  project: Pick<Project, "id" | "name" | "domains" | "createdAt">;
  members: ProjectMember[];
  contributions: Contribution[];
  currentUserName?: string;
}

function getVerificationBadge(status: DnaRichNode["verificationStatus"]) {
  switch (status) {
    case "verified":
      return "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    case "flagged":
      return "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30";
    case "proposed":
      return "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30";
    default:
      return "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700";
  }
}

export function ProjectDnaPanel({
  project,
  members,
  contributions,
  currentUserName = "Team Reviewer",
}: ProjectDnaPanelProps) {
  const initialGraph = useMemo(
    () => buildProjectDnaGraph({ project, members, contributions }),
    [project, members, contributions]
  );

  const [edgesState, setEdgesState] = useState<DnaEdgeProvenance[]>(
    initialGraph.edges
  );

  useEffect(() => {
    setEdgesState(initialGraph.edges);
  }, [initialGraph]);

  // Toolbar filter & view state
  const [searchQuery, setSearchQuery] = useState("");
  const [memberFilter, setMemberFilter] = useState("all");
  const [domainFilter, setDomainFilter] = useState("all");
  const [milestoneFilter, setMilestoneFilter] = useState("all");
  const [confirmedOnly, setConfirmedOnly] = useState(false);
  const [hasEvidenceOnly, setHasEvidenceOnly] = useState(false);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>("inspect");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialGraph.nodes[0]?.id ?? null
  );
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Propose relationship mini-form
  const [proposeOpen, setProposeOpen] = useState(false);
  const [propSource, setPropSource] = useState(
    initialGraph.nodes[0]?.id ?? ""
  );
  const [propTarget, setPropTarget] = useState(
    initialGraph.nodes[initialGraph.nodes.length - 1]?.id ?? ""
  );
  const [propRelation, setPropRelation] =
    useState<DependencyEdgeType>("informed");
  const [propExplanation, setPropExplanation] = useState("");

  // Pan & Zoom state
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(0.86);
  const [pan, setPan] = useState({ x: 20, y: 20 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  const contributorOptions = useMemo(
    () =>
      Array.from(
        new Set(initialGraph.nodes.map((n) => n.contributor).filter(Boolean))
      ),
    [initialGraph.nodes]
  );

  const domainOptions = useMemo(
    () =>
      Array.from(
        new Set(initialGraph.nodes.map((n) => n.domain).filter(Boolean))
      ),
    [initialGraph.nodes]
  );

  const visibleEdges = useMemo(
    () =>
      confirmedOnly
        ? edgesState.filter((e) => e.status === "confirmed")
        : edgesState,
    [edgesState, confirmedOnly]
  );

  const matchingNodeIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return new Set(
      initialGraph.nodes
        .filter((node) => {
          if (memberFilter !== "all" && node.contributor !== memberFilter) {
            return false;
          }
          if (domainFilter !== "all" && node.domain !== domainFilter) {
            return false;
          }
          if (milestoneFilter !== "all" && node.milestoneId !== milestoneFilter) {
            return false;
          }
          if (hasEvidenceOnly && node.supportingEvidence.length === 0) {
            return false;
          }
          if (q) {
            const matches =
              node.title.toLowerCase().includes(q) ||
              node.contributor.toLowerCase().includes(q) ||
              node.domain.toLowerCase().includes(q) ||
              node.description.toLowerCase().includes(q);
            if (!matches) return false;
          }
          return true;
        })
        .map((n) => n.id)
    );
  }, [
    initialGraph.nodes,
    searchQuery,
    memberFilter,
    domainFilter,
    milestoneFilter,
    hasEvidenceOnly,
  ]);

  const positions = useMemo(
    () => computeDnaNodePositions(initialGraph.nodes, edgesState),
    [initialGraph.nodes, edgesState]
  );

  const canvasBounds = useMemo(() => {
    const vals = Object.values(positions);
    if (vals.length === 0) return { width: 960, height: 480 };
    const maxX = Math.max(...vals.map((p) => p.x + NODE_WIDTH + 60));
    const maxY = Math.max(...vals.map((p) => p.y + NODE_HEIGHT + 60));
    return {
      width: Math.max(960, maxX),
      height: Math.max(460, maxY),
    };
  }, [positions]);

  const lineageHighlight = useMemo(() => {
    if (!selectedNodeId || selectionMode === "inspect") return null;
    return getRelatedLineageIds(
      selectedNodeId,
      visibleEdges,
      selectionMode === "upstream" ? "upstream" : "downstream"
    );
  }, [selectedNodeId, selectionMode, visibleEdges]);

  const fitToScreen = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const vw = el.clientWidth || 860;
    const vh = el.clientHeight || 460;
    const scaleX = (vw - 32) / canvasBounds.width;
    const scaleY = (vh - 32) / canvasBounds.height;
    const nextZoom = Math.min(1.15, Math.max(0.45, Math.min(scaleX, scaleY)));
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.max(12, Math.round((vw - canvasBounds.width * nextZoom) / 2)),
      y: Math.max(12, Math.round((vh - canvasBounds.height * nextZoom) / 2)),
    });
  }, [canvasBounds.height, canvasBounds.width]);

  const resetView = () => {
    setSearchQuery("");
    setMemberFilter("all");
    setDomainFilter("all");
    setMilestoneFilter("all");
    setConfirmedOnly(false);
    setHasEvidenceOnly(false);
    setSelectionMode("inspect");
    setZoom(0.86);
    setPan({ x: 20, y: 20 });
  };

  useEffect(() => {
    fitToScreen();
  }, [fitToScreen]);

  const focusNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    setSelectedEdgeId(null);
    const pos = positions[nodeId];
    const el = viewportRef.current;
    if (!pos || !el) return;
    const vw = el.clientWidth || 860;
    const vh = el.clientHeight || 460;
    setPan({
      x: Math.round(vw / 2 - (pos.x + NODE_WIDTH / 2) * zoom),
      y: Math.round(vh / 2 - (pos.y + NODE_HEIGHT / 2) * zoom),
    });
  };

  const toggleEdgeStatus = (edgeId: string) => {
    setEdgesState((prev) =>
      prev.map((e) =>
        e.id === edgeId
          ? {
              ...e,
              status: e.status === "confirmed" ? "proposed" : "confirmed",
            }
          : e
      )
    );
  };

  const handleProposeEdge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!propSource || !propTarget || propSource === propTarget) return;
    const sourceNode = initialGraph.nodes.find((n) => n.id === propSource);
    const newEdge: DnaEdgeProvenance = {
      id: `edge_prop_${Date.now()}`,
      sourceNodeId: propSource,
      targetNodeId: propTarget,
      relationType: propRelation,
      creator: currentUserName,
      explanation:
        propExplanation.trim() ||
        `Proposed ${propRelation} dependency for team confirmation.`,
      supportingEvidence:
        sourceNode?.supportingEvidence[0]?.title ??
        sourceNode?.title ??
        "Project Workspace",
      supportingUrl: sourceNode?.supportingEvidence[0]?.url ?? null,
      status: "proposed",
      createdAt: new Date().toISOString(),
    };
    setEdgesState((prev) => [...prev, newEdge]);
    setSelectedEdgeId(newEdge.id);
    setPropExplanation("");
    setProposeOpen(false);
  };

  const selectedNode = useMemo(
    () => initialGraph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [initialGraph.nodes, selectedNodeId]
  );

  const selectedEdge = useMemo(
    () => edgesState.find((e) => e.id === selectedEdgeId) ?? null,
    [edgesState, selectedEdgeId]
  );

  const upstreamEdges = useMemo(
    () =>
      selectedNode
        ? visibleEdges.filter((e) => e.targetNodeId === selectedNode.id)
        : [],
    [selectedNode, visibleEdges]
  );

  const downstreamEdges = useMemo(
    () =>
      selectedNode
        ? visibleEdges.filter((e) => e.sourceNodeId === selectedNode.id)
        : [],
    [selectedNode, visibleEdges]
  );

  const nodeById = useMemo(
    () => new Map(initialGraph.nodes.map((n) => [n.id, n])),
    [initialGraph.nodes]
  );

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    memberFilter !== "all" ||
    domainFilter !== "all" ||
    milestoneFilter !== "all" ||
    hasEvidenceOnly;

  return (
    <div className="space-y-4">
      {/* Header + Toolbar Controls */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <GitFork className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Project DNA — Contribution Dependency Graph
              </h2>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                {initialGraph.nodes.length} nodes · {visibleEdges.length} edges
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Trace how research, code, hardware tests, defects, and visual
              decks connect across teammates. Click any node to inspect
              evidence and upstream/downstream impact.
            </p>
          </div>

          {/* Canvas Zoom / Fit / Reset + Propose Link */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.max(0.4, Number((z - 0.12).toFixed(2))))
              }
              aria-label="Zoom out"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 min-w-[48px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(1.6, Number((z + 0.12).toFixed(2))))
              }
              aria-label="Zoom in"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={fitToScreen}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs font-medium cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Fit</span>
            </button>
            <button
              type="button"
              onClick={resetView}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs font-medium cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setProposeOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white text-xs font-semibold shadow-xs active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Propose Link</span>
            </button>
          </div>
        </div>

        {/* Propose Relationship Form */}
        {proposeOpen && (
          <form
            onSubmit={handleProposeEdge}
            className="rounded-xl border border-teal-500/35 bg-teal-50/70 dark:bg-teal-950/30 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end text-xs"
          >
            <div>
              <label
                htmlFor="dna-prop-source"
                className="block text-[11px] font-semibold mb-1"
              >
                Source Node
              </label>
              <select
                id="dna-prop-source"
                value={propSource}
                onChange={(e) => setPropSource(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {initialGraph.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="dna-prop-rel"
                className="block text-[11px] font-semibold mb-1"
              >
                Relationship
              </label>
              <select
                id="dna-prop-rel"
                value={propRelation}
                onChange={(e) =>
                  setPropRelation(e.target.value as DependencyEdgeType)
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              >
                {RELATION_TYPES.map((r) => (
                  <option key={r} value={r}>
                    {DNA_RELATION_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="dna-prop-target"
                className="block text-[11px] font-semibold mb-1"
              >
                Target Node
              </label>
              <select
                id="dna-prop-target"
                value={propTarget}
                onChange={(e) => setPropTarget(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {initialGraph.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="dna-prop-why"
                className="block text-[11px] font-semibold mb-1"
              >
                Explanation
              </label>
              <input
                id="dna-prop-why"
                type="text"
                maxLength={180}
                value={propExplanation}
                onChange={(e) => setPropExplanation(e.target.value)}
                placeholder="Why are these linked?"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={propSource === propTarget}
                className="flex-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold disabled:opacity-50 cursor-pointer"
              >
                Add Proposed
              </button>
              <button
                type="button"
                onClick={() => setProposeOpen(false)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar + Selection Mode Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search node or member..."
              aria-label="Search Project DNA nodes"
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 w-48"
            />
          </div>

          <select
            aria-label="Filter by member"
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60"
          >
            <option value="all">All Members</option>
            {contributorOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by domain"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60"
          >
            <option value="all">All Domains</option>
            {domainOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by milestone"
            value={milestoneFilter}
            onChange={(e) => setMilestoneFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60"
          >
            <option value="all">All Milestones</option>
            {initialGraph.milestones.map((ms) => (
              <option key={ms.id} value={ms.id}>
                {ms.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setConfirmedOnly((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-medium cursor-pointer transition-colors ${
              confirmedOnly
                ? "bg-teal-600 text-white border-teal-600"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400/60"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Confirmed only</span>
          </button>

          <button
            type="button"
            onClick={() => setHasEvidenceOnly((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border font-medium cursor-pointer transition-colors ${
              hasEvidenceOnly
                ? "bg-teal-600 text-white border-teal-600"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400/60"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Has evidence only</span>
          </button>

          <div className="flex flex-wrap items-center gap-1 ml-auto bg-slate-100/90 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700">
            {(
              [
                { id: "inspect", label: "Inspect" },
                { id: "upstream", label: "Highlight upstream dependencies" },
                { id: "downstream", label: "Highlight downstream outcomes" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setSelectionMode(mode.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  selectionMode === mode.id
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Edge Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-6 h-0.5 bg-teal-600 dark:bg-teal-400 inline-block" />
            <span>Confirmed relationship (solid)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-6 border-t-2 border-dashed border-amber-500 inline-block" />
            <span>Proposed relationship (dashed)</span>
          </span>
          <span className="text-slate-400 dark:text-slate-500">
            Drag background to pan · Click node for evidence · Click edge label
            to toggle Confirmed/Proposed
          </span>
        </div>
      </div>

      {/* Main Graph Canvas + Side Inspector Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Interactive Pan/Zoom Graph Viewport */}
        <div
          ref={viewportRef}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("[data-dna-interactive]")) {
              return;
            }
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              origPanX: pan.x,
              origPanY: pan.y,
            };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            setPan({
              x: dragRef.current.origPanX + (e.clientX - dragRef.current.startX),
              y: dragRef.current.origPanY + (e.clientY - dragRef.current.startY),
            });
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          onPointerLeave={() => {
            dragRef.current.active = false;
          }}
          className="xl:col-span-8 relative h-[520px] rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/85 overflow-hidden shadow-sm select-none cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(20, 184, 166, 0.14) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        >
          {initialGraph.nodes.length === 0 ? (
            <div className="h-full flex items-center justify-center p-6 text-xs text-slate-500 dark:text-slate-400">
              Log project contributions to populate the interactive Project DNA
              dependency graph.
            </div>
          ) : (
            <div
              style={{
                width: `${canvasBounds.width}px`,
                height: `${canvasBounds.height}px`,
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "0 0",
              }}
              className="relative"
            >
              {/* SVG Edges Layer */}
              <svg
                width={canvasBounds.width}
                height={canvasBounds.height}
                className="absolute inset-0 pointer-events-none"
              >
                <defs>
                  <marker
                    id="dna-arrow-confirmed"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#0d9488" />
                  </marker>
                  <marker
                    id="dna-arrow-proposed"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                  </marker>
                </defs>

                {visibleEdges.map((edge) => {
                  const sPos = positions[edge.sourceNodeId];
                  const tPos = positions[edge.targetNodeId];
                  if (!sPos || !tPos) return null;

                  const x1 = sPos.x + NODE_WIDTH;
                  const y1 = sPos.y + NODE_HEIGHT / 2;
                  const x2 = tPos.x;
                  const y2 = tPos.y + NODE_HEIGHT / 2;
                  const midX = (x1 + x2) / 2;
                  const pathD = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

                  const isLineageHit =
                    !lineageHighlight || lineageHighlight.edgeIds.has(edge.id);
                  const isFilterHit =
                    !hasActiveFilter ||
                    (matchingNodeIds.has(edge.sourceNodeId) &&
                      matchingNodeIds.has(edge.targetNodeId));
                  const dimmed = !isLineageHit || !isFilterHit;
                  const isProposed = edge.status === "proposed";
                  const isSelectedEdge = selectedEdgeId === edge.id;

                  return (
                    <path
                      key={edge.id}
                      d={pathD}
                      fill="none"
                      stroke={
                        isSelectedEdge
                          ? "#0284c7"
                          : isProposed
                          ? "#f59e0b"
                          : "#0d9488"
                      }
                      strokeWidth={isSelectedEdge ? 3 : 2}
                      strokeDasharray={isProposed ? "6 4" : undefined}
                      strokeOpacity={dimmed ? 0.16 : 0.85}
                      markerEnd={
                        isProposed
                          ? "url(#dna-arrow-proposed)"
                          : "url(#dna-arrow-confirmed)"
                      }
                    />
                  );
                })}
              </svg>

              {/* Clickable Edge Labels Layer */}
              {visibleEdges.map((edge) => {
                const sPos = positions[edge.sourceNodeId];
                const tPos = positions[edge.targetNodeId];
                if (!sPos || !tPos) return null;
                const labelX = (sPos.x + NODE_WIDTH + tPos.x) / 2;
                const labelY = (sPos.y + tPos.y) / 2 + NODE_HEIGHT / 2;
                const isLineageHit =
                  !lineageHighlight || lineageHighlight.edgeIds.has(edge.id);
                const isFilterHit =
                  !hasActiveFilter ||
                  (matchingNodeIds.has(edge.sourceNodeId) &&
                    matchingNodeIds.has(edge.targetNodeId));
                const dimmed = !isLineageHit || !isFilterHit;
                const isProposed = edge.status === "proposed";

                return (
                  <button
                    key={`${edge.id}_lbl`}
                    type="button"
                    data-dna-interactive="true"
                    onClick={() => {
                      setSelectedEdgeId(edge.id);
                    }}
                    style={{
                      left: `${labelX}px`,
                      top: `${labelY}px`,
                      transform: "translate(-50%, -50%)",
                    }}
                    className={`absolute px-2 py-0.5 rounded-full text-[9px] font-mono font-semibold border shadow-xs cursor-pointer transition-all ${
                      dimmed ? "opacity-20" : "opacity-100"
                    } ${
                      selectedEdgeId === edge.id
                        ? "bg-sky-600 text-white border-sky-600 scale-105"
                        : isProposed
                        ? "bg-amber-50 dark:bg-amber-950/90 text-amber-800 dark:text-amber-200 border-amber-400/70 border-dashed hover:border-amber-500"
                        : "bg-white/95 dark:bg-slate-900/95 text-teal-800 dark:text-teal-200 border-teal-500/40 hover:border-teal-600"
                    }`}
                  >
                    {edge.relationType}
                    {isProposed ? " · proposed" : ""}
                  </button>
                );
              })}

              {/* Nodes Layer */}
              {initialGraph.nodes.map((node) => {
                const pos = positions[node.id];
                if (!pos) return null;
                const cat = DNA_CATEGORY_META[node.category];
                const isSelected = selectedNodeId === node.id;
                const isLineageHit =
                  !lineageHighlight || lineageHighlight.nodeIds.has(node.id);
                const isFilterHit = !hasActiveFilter || matchingNodeIds.has(node.id);
                const dimmed = !isLineageHit || !isFilterHit;

                return (
                  <button
                    key={node.id}
                    type="button"
                    data-dna-interactive="true"
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      setSelectedEdgeId(null);
                    }}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      width: `${NODE_WIDTH}px`,
                      height: `${NODE_HEIGHT}px`,
                    }}
                    className={`absolute text-left rounded-2xl border p-3 flex flex-col justify-between transition-all duration-150 cursor-pointer ${
                      dimmed ? "opacity-25" : "opacity-100"
                    } ${
                      isSelected
                        ? "border-teal-600 dark:border-teal-400 ring-2 ring-teal-500/30 bg-white dark:bg-slate-900 shadow-lg"
                        : "border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 hover:border-teal-500/60 hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded-full border ${cat.colorClass}`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: cat.dotColor }}
                        />
                        <span>{cat.label}</span>
                      </span>
                      <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400 truncate">
                        {node.domain}
                      </span>
                    </div>

                    <div className="font-semibold text-[11px] leading-snug text-slate-900 dark:text-slate-100 line-clamp-2">
                      {node.title}
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="truncate font-medium">
                        {node.contributor}
                      </span>
                      {node.supportingEvidence.length > 0 && (
                        <span className="font-mono text-[9px] px-1.5 py-0.2 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20 shrink-0">
                          {node.supportingEvidence[0].typeLabel}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Side Inspector Panel (Node or Edge Provenance) */}
        <aside className="xl:col-span-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-4 sm:p-5 space-y-4 shadow-sm max-h-[520px] overflow-y-auto text-xs">
          {selectedEdge ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3">
                <div className="space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-teal-700 dark:text-teal-400 font-semibold flex items-center gap-1">
                    <GitCommitHorizontal className="w-3.5 h-3.5" />
                    Edge Provenance
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {nodeById.get(selectedEdge.sourceNodeId)?.title ??
                      selectedEdge.sourceNodeId}{" "}
                    →{" "}
                    {nodeById.get(selectedEdge.targetNodeId)?.title ??
                      selectedEdge.targetNodeId}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEdgeId(null)}
                  aria-label="Close edge inspector"
                  className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-800 dark:text-teal-200 border border-teal-500/25">
                  {selectedEdge.relationType}
                </span>
                <span
                  className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${
                    selectedEdge.status === "confirmed"
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                      : "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30"
                  }`}
                >
                  {selectedEdge.status}
                </span>
              </div>

              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedEdge.explanation}
              </p>

              <dl className="space-y-1.5 text-[11px] rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3">
                <div>
                  <dt className="font-semibold inline">Creator: </dt>
                  <dd className="inline text-slate-600 dark:text-slate-300">
                    {selectedEdge.creator}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold inline">
                    Supporting Evidence:{" "}
                  </dt>
                  <dd className="inline text-slate-600 dark:text-slate-300">
                    {selectedEdge.supportingEvidence}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold inline">Recorded: </dt>
                  <dd className="inline font-mono text-slate-500 dark:text-slate-400">
                    {selectedEdge.createdAt.slice(0, 10)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => toggleEdgeStatus(selectedEdge.id)}
                className="w-full px-3 py-2 rounded-xl border border-teal-500/40 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 hover:bg-teal-600 hover:text-white font-semibold transition-colors cursor-pointer"
              >
                {selectedEdge.status === "confirmed"
                  ? "Mark as Proposed (Dashed)"
                  : "Confirm Relationship (Solid)"}
              </button>
            </div>
          ) : selectedNode ? (
            <div className="space-y-4">
              <div className="space-y-2 border-b border-slate-200/80 dark:border-slate-800 pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${DNA_CATEGORY_META[selectedNode.category].colorClass}`}
                  >
                    {DNA_CATEGORY_META[selectedNode.category].label}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border capitalize ${getVerificationBadge(
                      selectedNode.verificationStatus
                    )}`}
                  >
                    {selectedNode.verificationStatus}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    {selectedNode.domain}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {selectedNode.title}
                </h3>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  Contributor:{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedNode.contributor}
                  </span>
                </p>
              </div>

              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedNode.description}
              </p>

              {/* Supporting Evidence */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Supporting Evidence ({selectedNode.supportingEvidence.length})
                </p>
                {selectedNode.supportingEvidence.map((ev, i) => {
                  const safeUrl =
                    ev.url && isSafeEvidenceReference(ev.url) ? ev.url : null;
                  const isImage =
                    safeUrl && /\.(jpe?g|png|webp)(\?.*)?$/i.test(safeUrl);
                  const isDocx =
                    safeUrl && safeUrl.toLowerCase().endsWith(".docx");

                  return (
                    <div
                      key={`${ev.title}_${i}`}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-2.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-teal-500/12 text-teal-800 dark:text-teal-200 border border-teal-500/25">
                              {ev.typeLabel}
                            </span>
                            {ev.isDemoArtifact && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-emerald-700 dark:text-emerald-300">
                                <BadgeCheck className="w-3 h-3" /> Verified Demo
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-slate-800 dark:text-slate-200 mt-1 truncate">
                            {ev.title}
                          </p>
                        </div>

                        {safeUrl &&
                          (isDocx ? (
                            <a
                              href={safeUrl}
                              download
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500 text-teal-700 dark:text-teal-300 text-[10px] font-mono shrink-0"
                            >
                              <Download className="w-3 h-3" />
                              Download
                            </a>
                          ) : (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500 text-teal-700 dark:text-teal-300 text-[10px] font-mono shrink-0"
                            >
                              Open
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                      </div>

                      {isImage && safeUrl && (
                        <img
                          src={safeUrl}
                          alt={ev.title}
                          className="w-full max-h-32 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Linked Task, Related Contributors, Source */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3 space-y-1.5 text-[11px]">
                {selectedNode.linkedTask && (
                  <p className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                    <Layers className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Linked Task:</strong> {selectedNode.linkedTask}
                    </span>
                  </p>
                )}
                {selectedNode.relatedContributors.length > 0 && (
                  <p className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                    <Users className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Related Contributors:</strong>{" "}
                      {selectedNode.relatedContributors.join(", ")}
                    </span>
                  </p>
                )}
                <p className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Original Source:</strong>{" "}
                    {selectedNode.originalSource}
                  </span>
                </p>
              </div>

              {/* Upstream Dependencies */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <ArrowDownLeft className="w-3.5 h-3.5 text-teal-600" />
                  <span>Upstream Dependencies ({upstreamEdges.length})</span>
                </p>
                {upstreamEdges.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    Root entry — no upstream dependencies.
                  </p>
                ) : (
                  upstreamEdges.map((e) => {
                    const src = nodeById.get(e.sourceNodeId);
                    if (!src) return null;
                    return (
                      <div
                        key={e.id}
                        className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-2.5 space-y-1 bg-slate-50/50 dark:bg-slate-950/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => focusNode(src.id)}
                            className="font-semibold text-teal-700 dark:text-teal-300 hover:underline text-left cursor-pointer"
                          >
                            {src.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleEdgeStatus(e.id)}
                            className={`font-mono text-[9px] px-1.5 py-0.5 rounded-full border shrink-0 cursor-pointer ${
                              e.status === "confirmed"
                                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                : "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30"
                            }`}
                          >
                            {e.relationType} · {e.status}
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {e.explanation}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Downstream Outcomes */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5 text-teal-600" />
                  <span>Downstream Outcomes ({downstreamEdges.length})</span>
                </p>
                {downstreamEdges.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    Terminal outcome node — no downstream items.
                  </p>
                ) : (
                  downstreamEdges.map((e) => {
                    const tgt = nodeById.get(e.targetNodeId);
                    if (!tgt) return null;
                    return (
                      <div
                        key={e.id}
                        className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-2.5 space-y-1 bg-slate-50/50 dark:bg-slate-950/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => focusNode(tgt.id)}
                            className="font-semibold text-teal-700 dark:text-teal-300 hover:underline text-left cursor-pointer"
                          >
                            {tgt.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleEdgeStatus(e.id)}
                            className={`font-mono text-[9px] px-1.5 py-0.5 rounded-full border shrink-0 cursor-pointer ${
                              e.status === "confirmed"
                                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                : "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30"
                            }`}
                          >
                            {e.relationType} · {e.status}
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {e.explanation}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <p className="text-slate-500 dark:text-slate-400">
              Select any node or edge in the Project DNA graph to inspect
              contributors, supporting evidence, and dependencies.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
