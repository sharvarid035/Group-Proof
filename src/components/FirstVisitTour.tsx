"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  LayoutDashboard,
  Layers,
  LogIn,
  Sparkles,
  X,
} from "lucide-react";

export const TOUR_STORAGE_KEY = "groupproof_tour_seen_v1";

interface TourStep {
  id: string;
  targetId: string;
  title: string;
  description: string;
  icon: typeof Sparkles;
  pills?: readonly string[];
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    id: "logo",
    targetId: "tour-logo",
    title: "Group-Proof Logo & Home",
    description:
      "Click the GroupProof brand logo anywhere in the app to return to the homepage without signing out.",
    icon: Compass,
  },
  {
    id: "signin",
    targetId: "tour-signin",
    title: "Sign In & Quick Demo",
    description:
      "Access your existing account—or open Quick Demo Access inside to try pre-seeded student and teacher views immediately.",
    icon: LogIn,
  },
  {
    id: "dashboard",
    targetId: "tour-dashboard",
    title: "Dashboard Role Chooser",
    description:
      "Switch cleanly between Teacher and individual Student views (Aarav, Riya, Kabir, Rohan) with zero stale session bleed.",
    icon: LayoutDashboard,
  },
  {
    id: "workspace",
    targetId: "tour-workspace",
    title: "5-Tab Project Workspace",
    description:
      "Inside any project: Overview tracks domain proportions, Log Evidence & Feed separate submissions from the timeline, AI Viva uses logged work, and Team & Settings manages roster and invites.",
    icon: Layers,
    pills: [
      "Overview",
      "Log Evidence",
      "Project Evidence Feed",
      "AI Viva",
      "Team & Settings",
    ],
  },
] as const;

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

interface FirstVisitTourProps {
  onDismiss: () => void;
}

/**
 * Compact 4-step spotlight walkthrough shown automatically on first visit
 * (via localStorage key `groupproof_tour_seen_v1`) and replayable on demand.
 */
export function FirstVisitTour({ onDismiss }: FirstVisitTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number; width: number }>({
    top: 84,
    left: 16,
    width: 356,
  });
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const StepIcon = currentStep.icon;

  const computeLayout = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const gap = 12;
    const cardW = Math.min(368, vw - margin * 2);
    const measuredH = popoverRef.current?.offsetHeight ?? 210;

    const targetEl = document.querySelector<HTMLElement>(
      `[data-tour-id="${currentStep.targetId}"]`
    );

    if (!targetEl) {
      setTargetRect(null);
      setPopoverPos({
        width: cardW,
        top: Math.max(margin, Math.round((vh - measuredH) / 2)),
        left: Math.max(margin, Math.round((vw - cardW) / 2)),
      });
      return;
    }

    const r = targetEl.getBoundingClientRect();
    const pad = 6;
    const spotTop = Math.max(4, r.top - pad);
    const spotLeft = Math.max(4, r.left - pad);
    const spotRight = Math.min(vw - 4, r.right + pad);
    const spotBottom = Math.min(vh - 4, r.bottom + pad);

    setTargetRect({
      top: spotTop,
      left: spotLeft,
      width: Math.max(24, spotRight - spotLeft),
      height: Math.max(24, spotBottom - spotTop),
      bottom: spotBottom,
      right: spotRight,
    });

    // Horizontal positioning centered near target, strictly clamped inside viewport
    const desiredLeft = r.left + r.width / 2 - cardW / 2;
    const clampedLeft = Math.min(Math.max(margin, desiredLeft), vw - cardW - margin);

    // Vertical placement: prefer below, fall back to above, then clamp cleanly
    let top: number;
    const spaceBelow = vh - r.bottom - gap - margin;
    const spaceAbove = r.top - gap - margin;

    if (spaceBelow >= measuredH) {
      top = r.bottom + gap;
    } else if (spaceAbove >= measuredH) {
      top = r.top - gap - measuredH;
    } else if (spaceBelow >= spaceAbove) {
      top = Math.min(r.bottom + gap, Math.max(margin, vh - measuredH - margin));
    } else {
      top = Math.max(margin, r.top - gap - measuredH);
    }

    // Final safety clamp so card never clips off bottom/top
    top = Math.min(Math.max(margin, top), Math.max(margin, vh - measuredH - margin));

    setPopoverPos({
      width: cardW,
      top: Math.round(top),
      left: Math.round(clampedLeft),
    });
  }, [currentStep.targetId]);

  // Scroll non-sticky targets smoothly into view on step change
  useEffect(() => {
    const targetEl = document.querySelector<HTMLElement>(
      `[data-tour-id="${currentStep.targetId}"]`
    );
    if (targetEl && !targetEl.closest("header")) {
      const r = targetEl.getBoundingClientRect();
      const inView = r.top >= 76 && r.bottom <= window.innerHeight - 24;
      if (!inView) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [currentStep.targetId]);

  useLayoutEffect(() => {
    computeLayout();
    const raf = requestAnimationFrame(computeLayout);

    const onUpdate = () => computeLayout();
    window.addEventListener("resize", onUpdate);
    window.addEventListener("scroll", onUpdate, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onUpdate);
      window.removeEventListener("scroll", onUpdate);
    };
  }, [computeLayout, stepIndex]);

  // Dismiss cleanly on Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onDismiss]);

  return (
    <>
      {/* Non-blocking spotlight cutout overlay */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-40 pointer-events-none overflow-hidden"
      >
        {targetRect ? (
          <div
            className="fixed rounded-xl border-2 border-teal-400/90 ring-4 ring-teal-500/25 transition-all duration-200 ease-out"
            style={{
              top: `${targetRect.top}px`,
              left: `${targetRect.left}px`,
              width: `${targetRect.width}px`,
              height: `${targetRect.height}px`,
              boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.44)",
            }}
          />
        ) : (
          <div className="fixed inset-0 bg-slate-900/40 transition-opacity duration-200" />
        )}
      </div>

      {/* Compact Floating Tooltip Card */}
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="false"
        aria-label={`Quick Tour Step ${stepIndex + 1} of ${TOUR_STEPS.length}: ${currentStep.title}`}
        style={{
          top: `${popoverPos.top}px`,
          left: `${popoverPos.left}px`,
          width: `${popoverPos.width}px`,
        }}
        className="fixed z-50 pointer-events-auto rounded-2xl border border-teal-500/60 dark:border-teal-400/50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl shadow-slate-900/15 dark:shadow-black/50 p-4 sm:p-5 text-slate-900 dark:text-slate-100 transition-all duration-200 ease-out"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-500/30 shrink-0">
              <StepIcon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Quick Tour · Step {stepIndex + 1} of {TOUR_STEPS.length}
              </p>
              <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
                {currentStep.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Skip tour"
          >
            <span>Skip tour</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Concise Description */}
        <p className="mt-3 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
          {currentStep.description}
        </p>

        {/* Optional concise tab pills on Step 4 */}
        {currentStep.pills && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {currentStep.pills.map((pill) => (
              <span
                key={pill}
                className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-teal-50/90 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 border border-teal-200/80 dark:border-teal-800/70"
              >
                {pill}
              </span>
            ))}
          </div>
        )}

        {/* Footer Controls + Step Dots */}
        <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
          {/* Step Dots */}
          <div className="flex items-center gap-1.5" aria-label="Tour progress">
            {TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIndex(idx)}
                aria-label={`Go to step ${idx + 1}: ${s.title}`}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  idx === stepIndex
                    ? "w-5 bg-teal-600 dark:bg-teal-400"
                    : "w-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-teal-400/70"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-400/60 hover:bg-teal-50 dark:hover:bg-teal-950/40 active:scale-[0.98] transition-all cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onDismiss();
                } else {
                  setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white text-xs font-semibold shadow-xs hover:shadow-md active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>{isLast ? "Done" : "Next"}</span>
              {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
