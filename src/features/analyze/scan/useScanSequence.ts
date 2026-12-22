"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { scanTimeline, STEP_MIN_MS, STEP_MIN_MS_FIRST, type ScanStep } from "@/lib/scan";
import { useScanStore } from "@/store/scan";

/**
 * The scan's clock: which step shows and how far it has drawn, from the worker's stages and the
 * time (src/lib/scan/timeline). The first scan of a visit holds each step longer; with reduced
 * motion there is nothing to watch, so it takes the short times. Draws a frame only while a step
 * is still drawing, and reports when the sequence has played.
 */
export function useScanSequence() {
  const reduced = useReducedMotion() ?? false;
  const events = useScanStore((s) => s.events);
  const doneAt = useScanStore((s) => s.doneAt);
  const skipped = useScanStore((s) => s.skipped);
  const markPlayed = useScanStore((s) => s.markPlayed);
  // Decided once, as the scan appears: "seen" turns true when this same scan finishes.
  const [minMs] = useState(() =>
    reduced || useScanStore.getState().seen ? STEP_MIN_MS : STEP_MIN_MS_FIRST,
  );
  const [now, setNow] = useState(() =>
    typeof performance === "undefined" ? 0 : performance.now(),
  );
  const timeline = scanTimeline({ events, doneAt, skipped, now, minMs });

  // New worker news: look at the clock once on the next frame.
  useEffect(() => {
    const id = requestAnimationFrame(() => setNow(performance.now()));
    return () => cancelAnimationFrame(id);
  }, [events, doneAt, skipped]);

  // Keep drawing only while a step is still drawing; otherwise wait for the worker (no idle loop).
  useEffect(() => {
    if (timeline.complete) {
      markPlayed();
      return;
    }
    if (timeline.nextChangeIn === null) return;
    const id = requestAnimationFrame(() => setNow(performance.now()));
    return () => cancelAnimationFrame(id);
  }, [timeline.complete, timeline.nextChangeIn, now, markPlayed]);

  const progressOf = (step: ScanStep) => {
    const s = timeline.steps.find((t) => t.step === step);
    if (!s || s.state === "pending") return 0;
    if (reduced || s.state === "done") return 1;
    return s.progress;
  };
  const reached = new Set(timeline.steps.filter((s) => s.state !== "pending").map((s) => s.step));
  return { timeline, progressOf, reached };
}
