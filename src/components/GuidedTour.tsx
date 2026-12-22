"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";

export interface GuidedTourStep {
  id: string;
  targetId: string;
  title: string;
  description: string;
  badge?: string;
}

interface GuidedTourProps {
  title: string;
  storageKey: string;
  steps: readonly GuidedTourStep[];
  preferredPlacement?: "below" | "right";
  autoOpenOnFirstVisit?: boolean;
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

/**
 * Reusable non-intrusive spotlight tour scoped to workspace tabs or sidebar items.
 * Never clicks or switches active tabs; renders a persistent bottom-right Tour launcher
 * and keeps Skip, Back, Next, Finish, and Esc dismissal always accessible.
 */
export function GuidedTour({
  title,
  storageKey,
  steps,
  preferredPlacement = "below",
  autoOpenOnFirstVisit = true,
}: GuidedTourProps) {
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [popoverPos, setPopoverPos] = useState({
    top: 96,
    left: 16,
    width: 356,
  });
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!autoOpenOnFirstVisit || steps.length === 0) return;
    try {
      const seen = window.localStorage.getItem(storageKey);
      if (!seen) {
        setOpen(true);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, [autoOpenOnFirstVisit, storageKey, steps.length]);

  const dismissTour = useCallback(() => {
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage access restrictions
    }
    setOpen(false);
  }, [storageKey]);

  const startTour = () => {
    setStepIndex(0);
    setOpen(true);
  };

  const currentStep = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  const computeLayout = useCallback(() => {
    if (!open || !currentStep) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const bottomReserved = 76; // keep clear of fixed bottom-5 right-5 Tour button
    const gap = 12;
    const cardW = Math.min(368, vw - margin * 2);
    const measuredH = popoverRef.current?.offsetHeight ?? 204;

    const targetEl = document.querySelector<HTMLElement>(
      `[data-tour-id="${currentStep.targetId}"]`
    );

    if (!targetEl) {
      setTargetRect(null);
      setPopoverPos({
        width: cardW,
        top: Math.max(margin, Math.round((vh - bottomReserved - measuredH) / 2)),
        left: Math.max(margin, Math.round((vw - cardW) / 2)),
      });
      return;
    }

    const r = targetEl.getBoundingClientRect();
    const pad = 5;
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

    const maxTop = Math.max(margin, vh - measuredH - bottomReserved);

    if (
      preferredPlacement === "right" &&
      vw >= 1024 &&
      vw - r.right - gap - cardW >= margin
    ) {
      const top = Math.min(Math.max(margin, r.top - 10), maxTop);
      const left = Math.min(r.right + gap, vw - cardW - margin);
      setPopoverPos({
        width: cardW,
        top: Math.round(top),
        left: Math.round(left),
      });
      return;
    }

    const desiredLeft = r.left + r.width / 2 - cardW / 2;
    const clampedLeft = Math.min(Math.max(margin, desiredLeft), vw - cardW - margin);

    const spaceBelow = vh - bottomReserved - r.bottom - gap;
    const spaceAbove = r.top - gap - margin;

    let top: number;
    if (spaceBelow >= measuredH) {
      top = r.bottom + gap;
    } else if (spaceAbove >= measuredH) {
      top = r.top - gap - measuredH;
    } else if (spaceBelow >= spaceAbove) {
      top = Math.min(r.bottom + gap, maxTop);
    } else {
      top = Math.max(margin, r.top - gap - measuredH);
    }

    top = Math.min(Math.max(margin, top), maxTop);

    setPopoverPos({
      width: cardW,
      top: Math.round(top),
      left: Math.round(clampedLeft),
    });
  }, [currentStep, open, preferredPlacement]);

  // Smoothly keep non-sticky target inside viewport without clicking or switching tabs
  useEffect(() => {
    if (!open || !currentStep) return;
    const targetEl = document.querySelector<HTMLElement>(
      `[data-tour-id="${currentStep.targetId}"]`
    );
    if (targetEl && !targetEl.closest("header")) {
      const r = targetEl.getBoundingClientRect();
      const inView = r.top >= 68 && r.bottom <= window.innerHeight - 80;
      if (!inView) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [open, currentStep]);

  useLayoutEffect(() => {
    if (!open) return;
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
  }, [computeLayout, open, stepIndex]);

  // Hovering a tour-tagged tab/sidebar button while tour is open previews its callout without clicking
  useEffect(() => {
    if (!open) return;
    const onPointerOver = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-tour-id]"
      );
      if (!target) return;
      const tid = target.getAttribute("data-tour-id");
      if (!tid) return;
      const idx = steps.findIndex((s) => s.targetId === tid);
      if (idx !== -1 && idx !== stepIndex) {
        setStepIndex(idx);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismissTour();
    };

    document.addEventListener("pointerover", onPointerOver);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [dismissTour, open, stepIndex, steps]);

  if (steps.length === 0) return null;

  return (
    <>
      {/* Persistent bottom-right Tour Launcher */}
      <button
        type="button"
        onClick={() => (open ? dismissTour() : startTour())}
        aria-expanded={open}
        aria-label={open ? "Close guided tour" : `Start ${title}`}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white text-xs font-semibold border border-teal-400/35 shadow-lg shadow-teal-900/20 hover:shadow-xl active:scale-[0.98] transition-all duration-200 cursor-pointer"
      >
        <Compass className="w-4 h-4" />
        <span>{open ? "Close Tour" : "Tour"}</span>
      </button>

      {open && currentStep && (
        <>
          {/* Non-blocking Spotlight Cutout Overlay */}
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
                  boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.42)",
                }}
              />
            ) : (
              <div className="fixed inset-0 bg-slate-900/35 transition-opacity duration-200" />
            )}
          </div>

          {/* Compact Floating Callout Card */}
          <div
            ref={popoverRef}
            role="dialog"
            aria-modal="false"
            aria-label={`${title} Step ${stepIndex + 1} of ${steps.length}: ${currentStep.title}`}
            style={{
              top: `${popoverPos.top}px`,
              left: `${popoverPos.left}px`,
              width: `${popoverPos.width}px`,
            }}
            className="fixed z-50 pointer-events-auto rounded-2xl border border-teal-500/60 dark:border-teal-400/50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl shadow-slate-900/20 dark:shadow-black/50 p-4 sm:p-5 text-slate-900 dark:text-slate-100 transition-all duration-200 ease-out"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  {title} · Step {stepIndex + 1} of {steps.length}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    {currentStep.title}
                  </h3>
                  {currentStep.badge && (
                    <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-full bg-teal-500/12 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                      {currentStep.badge}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={dismissTour}
                aria-label="Skip tour"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <span>Skip</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="mt-2.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentStep.description}
            </p>

            <p className="mt-2 text-[10px] text-slate-400 dark:text-slate-500">
              Hover any highlighted item to preview without switching tabs.
            </p>

            <div className="mt-3.5 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1" aria-label="Tour progress">
                {steps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`Preview ${s.title}`}
                    className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                      idx === stepIndex
                        ? "w-4 bg-teal-600 dark:bg-teal-400"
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
                      dismissTour();
                    } else {
                      setStepIndex((i) => Math.min(steps.length - 1, i + 1));
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-600 hover:to-teal-500 text-white text-xs font-semibold shadow-xs hover:shadow-md active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>{isLast ? "Finish" : "Next"}</span>
                  {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
