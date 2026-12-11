"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { LockIcon } from "@/components/icons";
import { BUTTON_OUTLINE } from "@/components/ui/buttons";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { HUE_NEUTRAL_CENTRE_DEG } from "@/lib/analysis/config";
import type { PhotoSummary } from "@/lib/analysis/score";
import { MODEL_DOWNLOAD_MB } from "@/lib/models";
import {
  ANALYSIS_STAGES,
  logLines,
  scanTimeline,
  STEP_FOR_STAGE,
  type AnalysisStage,
  type ScanStep,
} from "@/lib/scan";
import type { FlowPhoto } from "@/store/flow";
import { useScanStore } from "@/store/scan";
import { ScanOverlay } from "./ScanOverlay";
import { AbPlot, PhotoReadingView, RegionSwatches, ScanCard } from "./ScanReadings";

const key = (k: string) => k as MessageKey;

/** The worker stage behind each step, for the step names (`analyze.status.*`). */
const STAGE_FOR_STEP = Object.fromEntries(
  ANALYSIS_STAGES.map((stage) => [STEP_FOR_STAGE[stage], stage]),
) as Record<ScanStep, AnalysisStage>;

/**
 * The live scan panel on /analyze (M7.5b, prototype B, D-043). Left: the steps and a live log
 * from the worker's real stages and numbers. Centre: the user's own photo with the face mesh
 * drawing in and the sampled regions lighting up. Right: the region colours, the a*b* plot and
 * the photo-only reading. Each step starts when the worker reaches it and lasts at least a
 * short minimum; "Skip animation" jumps to the end. With reduced motion the steps still advance
 * (they are real progress) but nothing tweens.
 *
 * Privacy: everything drawn comes from numbers in the scan store (memory only, cleared with the
 * photo). The canvas draws lines over the `<img>` and never reads the photo's pixels (D-038).
 */
export function ScanPanel({
  photo,
  slow,
  summary,
}: {
  photo: FlowPhoto;
  /** The slow-download note (loading-model stage taking long). */
  slow: boolean;
  /** The photo summary once the result is in (null while running or when blocked). */
  summary: PhotoSummary | null;
}) {
  const t = useT();
  const reduced = useReducedMotion() ?? false;
  const geometry = useScanStore((s) => s.geometry);
  const readings = useScanStore((s) => s.readings);
  const events = useScanStore((s) => s.events);
  const doneAt = useScanStore((s) => s.doneAt);
  const skipped = useScanStore((s) => s.skipped);
  const skip = useScanStore((s) => s.skip);
  const markPlayed = useScanStore((s) => s.markPlayed);

  const [now, setNow] = useState(() =>
    typeof performance === "undefined" ? 0 : performance.now(),
  );
  const timeline = scanTimeline({ events, doneAt, skipped, now });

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

  const state = (step: ScanStep) => timeline.steps.find((s) => s.step === step);
  const progressOf = (step: ScanStep) => {
    const s = state(step);
    if (!s || s.state === "pending") return 0;
    if (reduced || s.state === "done") return 1;
    return s.progress;
  };
  const reachedSteps = new Set(
    timeline.steps.filter((s) => s.state !== "pending").map((s) => s.step),
  );
  const reached = (step: ScanStep) => reachedSteps.has(step);
  const lines = logLines({
    reached: reachedSteps,
    geometry: geometry
      ? { width: geometry.width, height: geometry.height, pointCount: geometry.points.length / 2 }
      : null,
    readings,
    skin: summary?.skin ?? null,
  });
  const active = timeline.active ?? "read";

  return (
    <section
      aria-label={t("analyze.scan.label")}
      data-testid="scan-panel"
      data-complete={timeline.complete || undefined}
      className="tm-night rounded-card p-4 md:p-6"
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* ── Steps and log ─────────────────────────────────────────────── */}
        <ScanCard>
          <p className="eyebrow text-accent">{t("analyze.scan.progress")}</p>
          <ol className="mt-3 space-y-2" data-testid="scan-steps">
            {timeline.steps.map((s) => (
              <li
                key={s.step}
                data-state={s.state}
                aria-current={s.state === "active" ? "step" : undefined}
                className={`flex items-center gap-3 text-[0.9375rem] ${s.state === "pending" ? "text-muted" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className={`block size-2.5 shrink-0 rounded-full border border-accent ${s.state === "done" ? "bg-accent" : s.state === "active" ? "bg-accent/50 motion-safe:animate-pulse" : ""}`}
                />
                {t(key(`analyze.status.${STAGE_FOR_STEP[s.step]}`))}
              </li>
            ))}
          </ol>
          {/* One polite live region: the current step, the one-time download note, the slow note. */}
          <div role="status">
            <span className="sr-only">
              {timeline.complete ? "" : `${t(key(`analyze.status.${STAGE_FOR_STEP[active]}`))}…`}
            </span>
            {active === "load" && !timeline.complete && (
              <p className="mt-3 text-sm text-muted">
                {t("analyze.status.download", { size: MODEL_DOWNLOAD_MB })}
              </p>
            )}
            {slow && (
              <p className="mt-3 border-l-2 border-accent pl-3 text-sm">
                {t("analyze.status.slow")}
              </p>
            )}
          </div>
          <ol
            aria-hidden="true"
            data-testid="scan-log"
            className="mt-4 space-y-1 border-t border-line pt-3 font-mono text-[0.75rem] leading-relaxed text-muted"
          >
            {lines.map((line) => (
              <li key={line.key}>
                {t(key(line.key), {
                  ...line.params,
                  ...(line.key === "analyze.scan.log.hue"
                    ? { neutral: HUE_NEUTRAL_CENTRE_DEG }
                    : {}),
                })}
              </li>
            ))}
          </ol>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <LockIcon className="shrink-0 text-accent" />
            {t("analyze.status.onDevice")}
          </p>
        </ScanCard>

        {/* ── The photo with the mesh ───────────────────────────────────── */}
        <div className="order-first flex flex-col items-center gap-4 lg:order-none">
          <div className="rounded-card border border-line bg-surface p-2">
            <div className="relative">
              {/* A blob: URL of the user's own file; next/image can't optimise it and needn't. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={t("analyze.previewAlt")}
                data-testid="scan-photo"
                className="block max-h-[60vh] w-auto max-w-full rounded-control"
              />
              <ScanOverlay
                geometry={geometry}
                meshProgress={progressOf("face")}
                regionsProgress={progressOf("sample")}
              />
            </div>
          </div>
          {!timeline.complete && (
            <button type="button" onClick={skip} className={BUTTON_OUTLINE} disabled={skipped}>
              {t("analyze.scan.skip")}
            </button>
          )}
        </div>

        {/* ── Readings ──────────────────────────────────────────────────── */}
        <div className="grid content-start gap-4">
          <ScanCard>
            <p className="eyebrow text-accent">{t("analyze.scan.plot.title")}</p>
            {readings && reached("sample") ? (
              <>
                <div className="mt-4">
                  <RegionSwatches readings={readings} />
                </div>
                <AbPlot readings={readings} />
              </>
            ) : (
              <div aria-hidden="true" className="mt-4 grid grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="mx-auto block size-12 rounded-full bg-line" />
                ))}
              </div>
            )}
          </ScanCard>
          {summary && reached("read") && (
            <ScanCard>
              <PhotoReadingView summary={summary} />
            </ScanCard>
          )}
        </div>
      </div>
    </section>
  );
}
