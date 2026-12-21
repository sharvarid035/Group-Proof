"use client";

import type { MemberAnalytics, WeeklyActivityPoint } from "@/types/domain";

interface ConsistencyTimelineProps {
  projectTimeline: WeeklyActivityPoint[];
  members: MemberAnalytics[];
}

function cadenceBadgeStyle(cadence: MemberAnalytics["cadenceLabel"]): string {
  switch (cadence) {
    case "Steady Cadence":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    case "Last-Minute Spike":
      return "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30";
    case "Early Drop-off":
      return "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30";
    default:
      return "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30";
  }
}

export function ConsistencyTimeline({
  projectTimeline,
  members,
}: ConsistencyTimelineProps) {
  const maxWeekly = Math.max(
    1,
    ...projectTimeline.map((w) => w.count),
    ...members.flatMap((m) => m.weeklyTimeline.map((w) => w.count))
  );

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-5 sm:p-6 space-y-5 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="border-b border-slate-200/80 dark:border-slate-800 pb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Weekly Consistency Timeline
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          5-week rolling cadence per team member (authored logs per week).
        </p>
      </div>

      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-4">
        <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Team Weekly Volume
        </p>
        <div className="grid grid-cols-5 gap-3 items-end h-24">
          {projectTimeline.map((wk) => {
            const pct = Math.round((wk.count / maxWeekly) * 100);
            return (
              <div
                key={wk.weekKey}
                className="flex flex-col items-center justify-end h-full gap-1.5"
              >
                <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {wk.count}
                </span>
                <div className="w-full max-w-[48px] rounded-lg bg-slate-200/70 dark:bg-slate-800 h-14 flex items-end overflow-hidden p-0.5">
                  <div
                    className="w-full rounded-md bg-gradient-to-t from-teal-700 to-emerald-500 transition-all duration-300"
                    style={{ height: `${wk.count > 0 ? Math.max(16, pct) : 0}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {wk.weekLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-slate-800 text-left font-mono text-[11px] text-slate-500 dark:text-slate-400">
              <th className="py-2.5 pr-3">Member</th>
              {projectTimeline.map((wk) => (
                <th key={wk.weekKey} className="py-2.5 px-2 text-center">
                  {wk.weekLabel}
                </th>
              ))}
              <th className="py-2.5 pl-3 text-right">Cadence Pattern</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
            {members.map((m) => (
              <tr
                key={m.userId}
                className="hover:bg-teal-50/40 dark:hover:bg-teal-950/20 transition-colors"
              >
                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {m.userName}
                </td>
                {m.weeklyTimeline.map((wk) => {
                  const intensity =
                    wk.count === 0
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
                      : wk.count === 1
                      ? "bg-teal-500/20 text-teal-800 dark:text-teal-200"
                      : wk.count === 2
                      ? "bg-teal-600/65 text-white"
                      : "bg-teal-600 text-white font-semibold shadow-xs";
                  return (
                    <td key={wk.weekKey} className="py-2.5 px-2 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-7 rounded-lg font-mono text-[11px] ${intensity}`}
                        title={`${m.userName}: ${wk.count} logs (${wk.weekLabel})`}
                      >
                        {wk.count}
                      </span>
                    </td>
                  );
                })}
                <td className="py-3 pl-3 text-right whitespace-nowrap">
                  <span
                    className={`inline-block text-[10px] font-mono font-medium px-2.5 py-1 rounded-full border ${cadenceBadgeStyle(
                      m.cadenceLabel
                    )}`}
                  >
                    {m.cadenceLabel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
