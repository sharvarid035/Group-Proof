"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { RedZoneAlert } from "@/types/domain";

interface RedZoneBannerProps {
  alerts: RedZoneAlert[];
}

export function RedZoneBanner({ alerts }: RedZoneBannerProps) {
  if (alerts.length === 0) {
    return (
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/80 dark:bg-emerald-950/30 px-5 py-3.5 flex items-center gap-3 text-xs text-emerald-900 dark:text-emerald-200 shadow-sm">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
          <CheckCircle2 className="w-4 h-4" />
        </span>
        <span>
          <span className="font-semibold">Project Health Normal:</span> No
          overload (&gt;60%), 2-week inactivity, or member drop-off signals
          detected.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 p-5 space-y-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="w-4 h-4" />
          </span>
          <span>Red Zone Monitoring Signals ({alerts.length} Active)</span>
        </div>
        <span className="text-[10px] font-mono font-semibold px-2.5 py-1 rounded-full bg-rose-600 text-white shadow-xs">
          REVIEW SIGNAL ONLY
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="rounded-xl border border-rose-200/90 dark:border-rose-800/50 bg-white/90 dark:bg-slate-900/90 p-3.5 text-xs space-y-1.5 shadow-xs hover:shadow-sm transition-all duration-200"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-rose-700 dark:text-rose-300">
                {alert.title}
              </span>
              {alert.metricValue && (
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-300/60 dark:border-rose-700/50 text-rose-700 dark:text-rose-300">
                  {alert.metricValue}
                </span>
              )}
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {alert.description}
            </p>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-rose-800/85 dark:text-rose-200/85">
        Monitoring alerts prompt supportive check-ins only and never prove
        misconduct or free-riding.
      </p>
    </div>
  );
}
