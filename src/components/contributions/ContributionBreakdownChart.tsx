"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  Info,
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
import { isSafeHttpUrl } from "@/lib/security/validation";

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

/**
 * Stacked horizontal contribution breakdown chart.
 * - One bar per student, colored by contribution domain.
 * - Supports all custom domains with deterministic palette mapping.
 * - Uses stable userId keys everywhere (never display names).
 * - Credit units: 1.0 primary author + 0.5 co-contributor/mentor shout-out (see D008).
 * - Activity records are evidence signals only — never effort, grades, or misconduct proof.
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
            authoredCount: authored.length,
            coContribCount: coContrib.length,
            weighted,
            contributionIds,
            color: domainColorMap.get(domain) ?? "#0f766e",
          };
        })
        .filter((seg) => seg.weighted > 0);

      const totalWeighted = segments.reduce((sum, s) => sum + s.weighted, 0);
      const totalAuthored = segments.reduce((sum, s) => sum + s.authoredCount, 0);
      const totalCoContrib = segments.reduce(
        (sum, s) => sum + s.coContribCount,
        0
      );

      return {
        member,
        segments,
        totalWeighted,
        totalAuthored,
        totalCoContrib,
      };
    });
  }, [visibleMembers, allDomains, selectedDomain, filteredContributions, domainColorMap]);

  const maxRowCredits = Math.max(
    1,
    ...memberRows.map((r) => r.totalWeighted)
  );
  const teamTotalWeighted = memberRows.reduce(
    (sum, r) => sum + r.totalWeighted,
    0
  );
  const teamTotalAuthored = memberRows.reduce(
    (sum, r) => sum + r.totalAuthored,
    0
  );

  const domainLegendTotals = useMemo(() => {
    return allDomains
      .filter((d) => selectedDomain === "all" || d === selectedDomain)
      .map((domain) => {
        const totalUnits = memberRows.reduce((sum, r) => {
          const seg = r.segments.find((s) => s.domain === domain);
          return sum + (seg?.weighted ?? 0);
        }, 0);
        return {
          domain,
          color: domainColorMap.get(domain) ?? "#0f766e",
          totalUnits,
        };
      });
  }, [allDomains, selectedDomain, memberRows, domainColorMap]);

  const provenanceItems = useMemo(() => {
    if (!provenance) return [];
    const allowed = new Set(provenance.contributionIds);
    return filteredContributions.filter((c) => allowed.has(c.id));
  }, [provenance, filteredContributions]);

  return (
    <div className="rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] p-5 space-y-5">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#d5dcd8] dark:border-[#253330] pb-3.5">
        <div>
          <h3 className="text-sm font-semibold">
            Contribution Distribution by Domain
          </h3>
          <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
            Stacked horizontal bars per student. Click any colored segment to
            inspect linked evidence and verification status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="sr-only" htmlFor="contrib-member-filter">
            Filter by member
          </label>
          <select
            id="contrib-member-filter"
            value={selectedMemberId}
            onChange={(e) => {
              setSelectedMemberId(e.target.value);
              setProvenance(null);
            }}
            className="px-2.5 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] text-xs"
          >
            <option value="all">All Members ({members.length})</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.userName}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="contrib-domain-filter">
            Filter by domain
          </label>
          <select
            id="contrib-domain-filter"
            value={selectedDomain}
            onChange={(e) => {
              setSelectedDomain(e.target.value);
              setProvenance(null);
            }}
            className="px-2.5 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] text-xs"
          >
            <option value="all">All Domains ({allDomains.length})</option>
            {allDomains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="contrib-range-filter">
            Filter by date range
          </label>
          <select
            id="contrib-range-filter"
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as DateRangePreset);
              setProvenance(null);
            }}
            className="px-2.5 py-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] text-xs"
          >
            <option value="all">All time</option>
            <option value="7d">Last 7 days</option>
            <option value="14d">Last 14 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </div>
      </div>

      {/* Domain Color Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
        {domainLegendTotals.map((item) => (
          <button
            key={item.domain}
            type="button"
            onClick={() =>
              setSelectedDomain(
                selectedDomain === item.domain ? "all" : item.domain
              )
            }
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border transition-colors cursor-pointer ${
              selectedDomain === item.domain
                ? "border-[#0f766e] bg-[#0f766e]/10 font-semibold"
                : "border-transparent hover:border-[#d5dcd8] dark:hover:border-[#253330]"
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-[2px] shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <span>{item.domain}</span>
            <span className="font-mono text-[#4b5f5a] dark:text-[#98aca7]">
              ({item.totalUnits.toFixed(item.totalUnits % 1 === 0 ? 0 : 1)})
            </span>
          </button>
        ))}
      </div>

      {/* Stacked Horizontal Bars */}
      {filteredContributions.length === 0 ? (
        <div className="rounded-md border border-dashed border-[#d5dcd8] dark:border-[#253330] py-10 px-4 text-center space-y-1">
          <p className="text-sm font-medium">No contributions match these filters</p>
          <p className="text-xs text-[#4b5f5a] dark:text-[#98aca7]">
            Try expanding the date range or switching back to all domains and members.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {memberRows.map((row) => {
            const barWidthPct =
              row.totalWeighted > 0
                ? Math.max(4, (row.totalWeighted / maxRowCredits) * 100)
                : 0;
            const authoredShare =
              teamTotalAuthored > 0
                ? Math.round((row.totalAuthored / teamTotalAuthored) * 100)
                : 0;
            const weightedShare =
              teamTotalWeighted > 0
                ? Math.round((row.totalWeighted / teamTotalWeighted) * 100)
                : 0;

            return (
              <div key={row.member.userId} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold truncate">
                      {row.member.userName}
                    </span>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-sm border border-[#d5dcd8] dark:border-[#253330] text-[#4b5f5a] dark:text-[#98aca7]">
                      {row.member.memberRole}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                    <span className="text-[#102420] dark:text-[#eef3f1] font-semibold">
                      {row.totalWeighted.toFixed(
                        row.totalWeighted % 1 === 0 ? 0 : 1
                      )}{" "}
                      credits
                    </span>{" "}
                    ({row.totalAuthored} authored
                    {row.totalCoContrib > 0
                      ? ` + ${row.totalCoContrib} co-contrib`
                      : ""}
                    {" · "}
                    {weightedShare}% weighted / {authoredShare}% authored)
                  </div>
                </div>

                {/* Stacked Bar Track */}
                <div className="w-full h-8 rounded-md bg-[#eff2f0] dark:bg-[#192422] border border-[#d5dcd8] dark:border-[#253330] overflow-hidden p-0.5">
                  {row.totalWeighted > 0 ? (
                    <div
                      className="h-full flex gap-[2px]"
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
                            }}
                            title={`${row.member.userName} · ${seg.domain}: ${seg.weighted} credits (${seg.authoredCount} authored, ${seg.coContribCount} co-contrib). Click to inspect evidence.`}
                            aria-label={`Inspect ${row.member.userName} contributions in ${seg.domain}: ${seg.weighted} credits`}
                            className={`h-full rounded-[3px] min-w-[10px] text-[10px] font-mono text-white font-semibold flex items-center justify-center transition-opacity cursor-pointer hover:opacity-90 ${
                              isSelected ? "ring-2 ring-offset-1 ring-[#102420] dark:ring-white" : ""
                            }`}
                          >
                            {segPct >= 14 ? (
                              <span className="truncate px-1">
                                {seg.weighted.toFixed(
                                  seg.weighted % 1 === 0 ? 0 : 1
                                )}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-full flex items-center px-2.5 text-[11px] font-mono text-[#4b5f5a] dark:text-[#98aca7]">
                      0 logged credits in selected window
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Honest Methodology & Interpretation Note */}
      <div className="flex items-start gap-2 pt-3 border-t border-[#d5dcd8] dark:border-[#253330] text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
        <Info className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400 shrink-0 mt-0.5" />
        <p>
          <strong>Unit formula (D008):</strong> Primary authored entry ={" "}
          <span className="font-mono">{CONTRIBUTION_WEIGHTS.author.toFixed(1)}</span>{" "}
          credit; co-contributor / mentor shout-out ={" "}
          <span className="font-mono">
            {CONTRIBUTION_WEIGHTS.coContributor.toFixed(1)}
          </span>{" "}
          credit. Counts reflect recorded evidence only—not effort, quality,
          misconduct, or academic grades.
        </p>
      </div>

      {/* Click-to-Verify Evidence Provenance Panel */}
      {provenance && (
        <div className="rounded-md border border-[#0f766e] bg-[#f6f7f5] dark:bg-[#0b100f] p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
                Evidence Provenance
              </p>
              <h4 className="text-sm font-semibold">
                {provenance.userName} — {provenance.domain} (
                {provenanceItems.length}{" "}
                {provenanceItems.length === 1 ? "entry" : "entries"})
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setProvenance(null)}
              aria-label="Close evidence provenance panel"
              className="p-1.5 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] cursor-pointer hover:bg-[#eff2f0] dark:hover:bg-[#192422]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-[#d5dcd8] dark:divide-[#253330] rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] overflow-hidden">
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
                item.evidenceUrl && isSafeHttpUrl(item.evidenceUrl)
                  ? item.evidenceUrl
                  : null;

              return (
                <div key={item.id} className="p-3.5 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[13px]">
                        {item.title}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm border border-[#d5dcd8] dark:border-[#253330]">
                        {meta?.shortLabel ?? item.evidenceType}
                      </span>
                      {item.isInvisibleWork && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                          <Sparkles className="w-2.5 h-2.5" /> Invisible Work
                        </span>
                      )}
                      {isCoContrib && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-300 border border-[#0f766e]/25">
                          <Users className="w-2.5 h-2.5" /> Shared credit (0.5 ·
                          Author: {item.authorName})
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                      {formatUtcDate(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-[#4b5f5a] dark:text-[#98aca7]">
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
                        className="inline-flex items-center gap-1 text-[#0f766e] dark:text-teal-400 hover:underline font-mono text-[11px]"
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
