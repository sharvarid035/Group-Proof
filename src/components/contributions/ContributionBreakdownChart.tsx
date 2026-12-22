"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Flag,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  CONTRIBUTION_WEIGHTS,
  EVIDENCE_TYPE_META,
  type Contribution,
  type ProjectMember,
} from "@/types/domain";
import { isSafeEvidenceReference } from "@/lib/security/validation";

interface ContributionBreakdownChartProps {
  domains: string[];
  members: ProjectMember[];
  contributions: Contribution[];
}

const DOMAIN_PALETTE = [
  "#0f766e", // teal
  "#2563eb", // blue
  "#d97706", // amber
  "#7c3aed", // violet
  "#059669", // emerald
  "#dc2626", // rose
  "#0284c7", // sky
  "#ca8a04", // yellow-ochre
  "#475569", // slate
  "#be185d", // berry
];

function getDomainColor(domain: string, index: number): string {
  if (index >= 0 && index < DOMAIN_PALETTE.length) {
    return DOMAIN_PALETTE[index];
  }
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = (hash * 31 + domain.charCodeAt(i)) | 0;
  }
  return DOMAIN_PALETTE[Math.abs(hash) % DOMAIN_PALETTE.length];
}

function formatUtcDate(iso: string): string {
  return iso.slice(0, 10);
}

type DateRangePreset = "all" | "7d" | "14d" | "30d";

interface DropdownOption {
  value: string;
  label: string;
}

function FilterDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (nextValue: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const currentLabel =
    options.find((opt) => opt.value === value)?.label ?? options[0]?.label ?? "";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:border-teal-400/70 dark:hover:border-teal-500/60 active:scale-[0.98] transition-all duration-200 cursor-pointer"
      >
        <span className="truncate max-w-[150px]">{currentLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180 text-teal-600 dark:text-teal-400" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute right-0 mt-1.5 min-w-[185px] max-h-60 overflow-y-auto z-30 rounded-xl shadow-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 space-y-0.5"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-semibold"
                    : "text-slate-700 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700 dark:hover:text-teal-300"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && (
                  <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Stacked horizontal contribution breakdown chart.
 * Displays pure visual color proportions across active domains.
 * Clicking any colored segment opens its verified evidence provenance panel.
 */
export function ContributionBreakdownChart({
  domains,
  members,
  contributions,
}: ContributionBreakdownChartProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>("all");
  const [selectedDomain, setSelectedDomain] = useState<string>("all");
  const [dateRange, setDateRange] = useState<DateRangePreset>("all");
  const [provenance, setProvenance] = useState<{
    userId: string;
    userName: string;
    domain: string;
    contributionIds: string[];
  } | null>(null);

  const allDomains = useMemo(() => {
    const set = new Set<string>(domains);
    for (const c of contributions) {
      set.add(c.domain);
    }
    return Array.from(set);
  }, [domains, contributions]);

  const domainColorMap = useMemo(() => {
    const map = new Map<string, string>();
    allDomains.forEach((d, idx) => map.set(d, getDomainColor(d, idx)));
    return map;
  }, [allDomains]);

  const filteredContributions = useMemo(() => {
    const nowMs = Date.now();
    const cutoffMs =
      dateRange === "7d"
        ? nowMs - 7 * 86_400_000
        : dateRange === "14d"
        ? nowMs - 14 * 86_400_000
        : dateRange === "30d"
        ? nowMs - 30 * 86_400_000
        : null;

    return contributions.filter((c) => {
      if (selectedDomain !== "all" && c.domain !== selectedDomain) return false;
      if (cutoffMs !== null && new Date(c.createdAt).getTime() < cutoffMs) {
        return false;
      }
      return true;
    });
  }, [contributions, selectedDomain, dateRange]);

  const visibleMembers = useMemo(
    () =>
      selectedMemberId === "all"
        ? members
        : members.filter((m) => m.userId === selectedMemberId),
    [members, selectedMemberId]
  );

  const memberRows = useMemo(() => {
    return visibleMembers.map((member) => {
      const segments = allDomains
        .filter((d) => selectedDomain === "all" || d === selectedDomain)
        .map((domain) => {
          const authored = filteredContributions.filter(
            (c) => c.authorId === member.userId && c.domain === domain
          );
          const coContrib = filteredContributions.filter(
            (c) =>
              c.domain === domain &&
              c.authorId !== member.userId &&
              c.coContributors.some((cc) => cc.userId === member.userId)
          );
          const weighted =
            authored.length * CONTRIBUTION_WEIGHTS.author +
            coContrib.length * CONTRIBUTION_WEIGHTS.coContributor;
          const contributionIds = Array.from(
            new Set([
              ...authored.map((c) => c.id),
              ...coContrib.map((c) => c.id),
            ])
          );
          return {
            domain,
            weighted,
            contributionIds,
            color: domainColorMap.get(domain) ?? "#0f766e",
          };
        })
        .filter((seg) => seg.weighted > 0);

      const totalWeighted = segments.reduce((sum, s) => sum + s.weighted, 0);

      return {
        member,
        segments,
        totalWeighted,
      };
    });
  }, [
    visibleMembers,
    allDomains,
    selectedDomain,
    filteredContributions,
    domainColorMap,
  ]);

  const maxRowVolume = Math.max(
    1,
    ...memberRows.map((r) => r.totalWeighted)
  );

  const domainLegendItems = useMemo(() => {
    return allDomains
      .filter((d) => selectedDomain === "all" || d === selectedDomain)
      .map((domain) => ({
        domain,
        color: domainColorMap.get(domain) ?? "#0f766e",
      }));
  }, [allDomains, selectedDomain, domainColorMap]);

  const provenanceItems = useMemo(() => {
    if (!provenance) return [];
    const allowed = new Set(provenance.contributionIds);
    return filteredContributions.filter((c) => allowed.has(c.id));
  }, [provenance, filteredContributions]);

  const memberOptions: DropdownOption[] = [
    { value: "all", label: `All Members (${members.length})` },
    ...members.map((m) => ({ value: m.userId, label: m.userName })),
  ];

  const domainOptions: DropdownOption[] = [
    { value: "all", label: `All Domains (${allDomains.length})` },
    ...allDomains.map((d) => ({ value: d, label: d })),
  ];

  const dateOptions: DropdownOption[] = [
    { value: "all", label: "All time" },
    { value: "7d", label: "Last 7 days" },
    { value: "14d", label: "Last 14 days" },
    { value: "30d", label: "Last 30 days" },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-5 shadow-sm hover:shadow-md transition-all duration-200">
      {/* Header & Custom Dropdown Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Contribution Distribution by Domain
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Visual domain proportions per member. Click any colored segment to
            verify the underlying evidence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            label="Filter by member"
            value={selectedMemberId}
            options={memberOptions}
            onChange={(val) => {
              setSelectedMemberId(val);
              setProvenance(null);
            }}
          />
          <FilterDropdown
            label="Filter by domain"
            value={selectedDomain}
            options={domainOptions}
            onChange={(val) => {
              setSelectedDomain(val);
              setProvenance(null);
            }}
          />
          <FilterDropdown
            label="Filter by date range"
            value={dateRange}
            options={dateOptions}
            onChange={(val) => {
              setDateRange(val as DateRangePreset);
              setProvenance(null);
            }}
          />
        </div>
      </div>

      {/* Clean Domain Color Legend (Dots + Names Only) */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {domainLegendItems.map((item) => {
          const isSelected = selectedDomain === item.domain;
          return (
            <button
              key={item.domain}
              type="button"
              onClick={() =>
                setSelectedDomain(isSelected ? "all" : item.domain)
              }
              className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full border active:scale-[0.98] transition-all duration-200 cursor-pointer ${
                isSelected
                  ? "border-teal-600/60 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 font-semibold"
                  : "border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-teal-400/60 hover:bg-teal-50/50 dark:hover:bg-teal-950/40"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.domain}</span>
            </button>
          );
        })}
      </div>

      {/* Softly Elevated Proportion Bars (Zero Numbers) */}
      {filteredContributions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 py-10 px-4 text-center space-y-1">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No contributions match these filters
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Try expanding the date range or switching back to all domains and
            members.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {memberRows.map((row) => {
            const barWidthPct =
              row.totalWeighted > 0
                ? Math.max(6, (row.totalWeighted / maxRowVolume) * 100)
                : 0;

            return (
              <div key={row.member.userId} className="space-y-1.5">
                <div className="flex items-center gap-2 min-w-0 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {row.member.userName}
                  </span>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                    {row.member.memberRole === "leader" ? "Team Leader" : "Member"}
                  </span>
                </div>

                {/* Rounded Pill Bar Track */}
                <div className="w-full h-7 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden p-1 shadow-inner">
                  {row.totalWeighted > 0 ? (
                    <div
                      className="h-full flex gap-1"
                      style={{ width: `${barWidthPct}%` }}
                    >
                      {row.segments.map((seg) => {
                        const segPct = (seg.weighted / row.totalWeighted) * 100;
                        const isSelected =
                          provenance?.userId === row.member.userId &&
                          provenance?.domain === seg.domain;
                        return (
                          <button
                            key={seg.domain}
                            type="button"
                            onClick={() =>
                              setProvenance(
                                isSelected
                                  ? null
                                  : {
                                      userId: row.member.userId,
                                      userName: row.member.userName,
                                      domain: seg.domain,
                                      contributionIds: seg.contributionIds,
                                    }
                              )
                            }
                            style={{
                              width: `${segPct}%`,
                              backgroundColor: seg.color,
                              backgroundImage:
                                "linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(0,0,0,0.06) 100%)",
                            }}
                            title={`${row.member.userName} · ${seg.domain} (${seg.contributionIds.length} linked ${seg.contributionIds.length === 1 ? "entry" : "entries"}) — Click to verify`}
                            aria-label={`Inspect ${row.member.userName} contributions in ${seg.domain}`}
                            className={`h-full rounded-full min-w-[14px] shadow-sm cursor-pointer hover:brightness-105 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 ${
                              isSelected
                                ? "ring-2 ring-offset-1 ring-slate-900 dark:ring-white"
                                : ""
                            }`}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-full flex items-center px-3 text-[11px] text-slate-400 dark:text-slate-500">
                      No contributions logged yet
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Click-to-Verify Evidence Provenance Panel */}
      {provenance && (
        <div className="rounded-2xl border border-teal-500/40 bg-teal-50/50 dark:bg-teal-950/25 p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-teal-700 dark:text-teal-400 font-semibold">
                Evidence Provenance
              </p>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {provenance.userName} — {provenance.domain} (
                {provenanceItems.length}{" "}
                {provenanceItems.length === 1 ? "entry" : "entries"})
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setProvenance(null)}
              aria-label="Close evidence provenance panel"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-all duration-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {provenanceItems.map((item) => {
              const meta = EVIDENCE_TYPE_META[item.evidenceType];
              const confirms = item.confirmations.filter(
                (r) => r.status === "confirm"
              ).length;
              const flags = item.confirmations.filter(
                (r) => r.status === "flag"
              ).length;
              const isCoContrib = item.authorId !== provenance.userId;
              const safeUrl =
                item.evidenceUrl && isSafeEvidenceReference(item.evidenceUrl)
                  ? item.evidenceUrl
                  : null;

              return (
                <div key={item.id} className="p-3.5 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[13px] text-slate-900 dark:text-slate-100">
                        {item.title}
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                        {meta?.shortLabel ?? item.evidenceType}
                      </span>
                      {item.isInvisibleWork && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                          <Sparkles className="w-2.5 h-2.5" /> Invisible Work
                        </span>
                      )}
                      {isCoContrib && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                          <Users className="w-2.5 h-2.5" /> Co-contributor (Author:{" "}
                          {item.authorName})
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {formatUtcDate(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" /> {confirms} confirmed
                      </span>
                      {flags > 0 && (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                          <Flag className="w-3 h-3" /> {flags} flagged
                        </span>
                      )}
                    </div>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 hover:underline font-mono text-[11px]"
                      >
                        <span>Verify Artifact</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
