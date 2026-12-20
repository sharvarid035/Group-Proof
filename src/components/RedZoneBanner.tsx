"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { RedZoneAlert } from "@/types/domain";

interface RedZoneBannerProps {
  alerts: RedZoneAlert[];
}

export function RedZoneBanner({ alerts }: RedZoneBannerProps) {
  if (alerts.length === 0) {
    return (
      <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>
          <span className="font-semibold">Project Health Normal:</span> No
          overload (&gt;60%), 2-week inactivity, or member drop-off signals
          detected.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-rose-500/35 bg-rose-500/10 p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
          <AlertTriangle className="w-4 h-4" />
          <span>Red Zone Monitoring Signals ({alerts.length} Active)</span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-sm bg-rose-600 text-white">
          REVIEW SIGNAL ONLY
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="rounded-md border border-rose-500/25 bg-white/85 dark:bg-[#121a18]/90 p-3 text-xs space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-rose-700 dark:text-rose-300">
                {alert.title}
              </span>
              {alert.metricValue && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm border border-rose-500/30 text-rose-700 dark:text-rose-300">
                  {alert.metricValue}
                </span>
              )}
            </div>
            <p className="text-[#233833] dark:text-[#c7d6d2] leading-relaxed">
              {alert.description}
            </p>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-rose-800/80 dark:text-rose-200/80">
        Monitoring alerts prompt supportive check-ins only and never prove
        misconduct or free-riding.
      </p>
    </div>
  );
}
