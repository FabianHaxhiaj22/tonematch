"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LockIcon } from "@/components/icons";
import { BUTTON_OUTLINE, BUTTON_PRIMARY, BUTTON_TEXT } from "@/components/ui/buttons";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { HUE_NEUTRAL_CENTRE_DEG, type RegionName } from "@/lib/analysis/config";
import type { PhotoSummary } from "@/lib/analysis/score";
import { MODEL_DOWNLOAD_MB } from "@/lib/models";
import {
  ANALYSIS_STAGES,
  logLines,
  STEP_FOR_STAGE,
  type AnalysisStage,
  type ScanGeometry,
  type ScanStep,
} from "@/lib/scan";
import type { FlowPhoto } from "@/store/flow";
import { useScanStore } from "@/store/scan";
import { flipTransform, HANDOFF_MS, takeStage } from "../handoff";
import { Split } from "../Split";
import { ScanOverlay } from "./ScanOverlay";
import { AbPlot, PhotoReadingView, RegionSwatches } from "./ScanReadings";
import { useScanSequence } from "./useScanSequence";

const key = (k: string) => k as MessageKey;

/** The worker stage behind each step, for the step names (`analyze.status.*`). */
const STAGE_FOR_STEP = Object.fromEntries(
  ANALYSIS_STAGES.map((stage) => [STEP_FOR_STAGE[stage], stage]),
) as Record<ScanStep, AnalysisStage>;

/** The white-paper step's hold on the photo: it becomes the thing to tap. */
export type PhotoTarget = {
  /** What to do, or how the last tap went, shown above the photo. */
  note: MessageKey;
  marker: { x: number; y: number } | null;
  describedBy: string;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
  onKeyDown: React.KeyboardEventHandler<HTMLButtonElement>;
};

/** The ways out of a scan that is taking too long. */
export type Stalled = { onRetry: () => void; onChooseAnother: () => void };

/**
 * The screens that hold the photo, as one split layout so the photo never leaves its place: the
 * scan, then the warnings and the white-paper step. The stage on the left shows the user's own
 * photo, with the face mesh drawing in and the sampled regions lighting up. While the scan plays,
 * the right side shows its progress and what has been read; afterwards it shows `children`.
 *
 * Privacy: everything drawn comes from numbers in the scan store (memory only, cleared with the
 * photo). The canvas draws lines over the `<img>` and never reads the photo's pixels (D-038).
 */
export function ScanPanel({
  photo,
  slow,
  stalled,
  summary,
  playing = true,
  header,
  target,
  targetRef,
  children,
}: {
  photo: FlowPhoto;
  /** The slow-download note (loading-model stage taking long). */
  slow: boolean;
  /** Set once the scan has run for too long. */
  stalled?: Stalled;
  /** The photo summary once the result is in (null while running or when blocked). */
  summary: PhotoSummary | null;
  /** False once the scan has played and `children` take over the right side. */
  playing?: boolean;
  /** The page heading above the right side. */
  header?: ReactNode;
  /** On the white-paper step: the photo takes taps and arrow keys. */
  target?: PhotoTarget;
  /** The photo button, so the white-paper step can give it focus back after "Undo". */
  targetRef?: React.Ref<HTMLButtonElement>;
  children?: ReactNode;
}) {
  const t = useT();
  const geometry = useScanStore((s) => s.geometry);
  const skipped = useScanStore((s) => s.skipped);
  const skip = useScanStore((s) => s.skip);
  const readings = useScanStore((s) => s.readings);
  const { timeline, progressOf, reached } = useScanSequence();
  const active = timeline.active ?? "read";
  const loading = playing && active === "load" && !timeline.complete;

  // The photo's frame: it keeps a 3:4 place until the photo has loaded (so nothing jumps), takes
  // the photo's own shape then, and the photo fades in. It also grows out of the stage the photo
  // was chosen on (a FLIP), unless motion is reduced.
  const frame = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  useLayoutEffect(() => {
    const el = frame.current;
    const from = takeStage();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!el || !from || reduced || typeof el.animate !== "function") return;
    const r = el.getBoundingClientRect();
    const to = { left: r.left, top: r.top, width: r.width, height: r.height };
    el.animate(
      [
        { transform: flipTransform(from, to), transformOrigin: "top left" },
        { transform: "none", transformOrigin: "top left" },
      ],
      { duration: HANDOFF_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    // Once, as the photo first appears.
  }, []);

  const image = (
    // A blob: URL of the user's own file; next/image can't optimise it and needn't.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.url}
      alt={target ? "" : t("analyze.previewAlt")}
      data-testid="scan-photo"
      draggable={false}
      onLoad={(e) => {
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
        if (w > 0 && h > 0) setRatio(w / h);
        setLoaded(true);
      }}
      className={`absolute inset-0 block size-full object-fill transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${loaded ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"}`}
    />
  );

  const stage = (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-6 md:px-10 lg:min-h-0">
      {target && (
        <p
          key={target.note}
          aria-hidden="true"
          data-testid="calibration-note"
          className="eyebrow tm-rise max-w-md bg-ink px-5 py-3 text-center text-on-ink"
        >
          {t(target.note)}
        </p>
      )}
      <div
        ref={frame}
        data-testid="scan-frame"
        className={`relative w-full ${playing ? "max-w-[calc(36svh*var(--r))]" : "max-w-[calc(48svh*var(--r))]"} transition-[aspect-ratio] duration-300 ease-out motion-reduce:transition-none lg:max-w-[calc((100svh-19rem)*var(--r))]`}
        style={{ aspectRatio: String(ratio ?? 3 / 4), "--r": ratio ?? 3 / 4 } as CSSProperties}
      >
        {!target && <Corners />}
        {target ? (
          <button
            ref={targetRef}
            type="button"
            onClick={target.onClick}
            onKeyDown={target.onKeyDown}
            aria-describedby={target.describedBy}
            aria-label={t("analyze.calibrate.photoLabel")}
            className="tm-beckon absolute inset-0 block cursor-crosshair overflow-hidden"
          >
            {image}
            {target.marker && (
              <span
                aria-hidden="true"
                data-testid="calibration-marker"
                className="pointer-events-none absolute size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_#151413,inset_0_0_0_2px_#151413]"
                style={{ left: `${target.marker.x * 100}%`, top: `${target.marker.y * 100}%` }}
              />
            )}
          </button>
        ) : (
          <div className="absolute inset-0 overflow-hidden">
            {image}
            <ScanOverlay
              geometry={geometry}
              meshProgress={progressOf("face")}
              regionsProgress={progressOf("sample")}
            />
            {playing && !timeline.complete && !geometry && (
              <span aria-hidden="true" className="tm-sweep" />
            )}
            {geometry && reached.has("sample") && (
              <RegionTags
                geometry={geometry}
                covered={REGION_TAGS.filter((n) => readings?.regions[n].covered)}
              />
            )}
            {loading && (
              <div
                aria-hidden="true"
                data-testid="scan-loading"
                className="tm-rise absolute inset-x-0 bottom-0 bg-surface/95 px-3 pt-2 text-xs text-muted"
              >
                {t("analyze.status.loading-model")}
                <span className="mt-2 block h-0.5 overflow-hidden bg-line">
                  <span className="tm-bar block h-full w-2/5 bg-ink" />
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      {playing && (
        <div className="flex min-h-12 items-center">
          {!timeline.complete && (
            <button type="button" onClick={skip} className={BUTTON_OUTLINE} disabled={skipped}>
              {t("analyze.scan.skip")}
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <Split
      stage={stage}
      stageClassName="tm-night"
      top
      {...(playing && {
        role: "region",
        "aria-label": t("analyze.scan.label"),
        "data-testid": "scan-panel",
        "data-complete": timeline.complete || undefined,
      })}
    >
      {header}
      {playing ? (
        <Progress
          slow={slow}
          stalled={stalled}
          summary={summary}
          sequence={{ timeline, progressOf, reached }}
        />
      ) : (
        children
      )}
    </Split>
  );
}

/** The right side while the scan plays: the step, the bar, then the colours and the reading. */
function Progress({
  slow,
  stalled,
  summary,
  sequence: { timeline, progressOf, reached },
}: {
  slow: boolean;
  stalled?: Stalled;
  summary: PhotoSummary | null;
  sequence: ReturnType<typeof useScanSequence>;
}) {
  const t = useT();
  const geometry = useScanStore((s) => s.geometry);
  const readings = useScanStore((s) => s.readings);
  const active = timeline.active ?? "read";
  const stepName = (step: ScanStep) => t(key(`analyze.status.${STAGE_FOR_STEP[step]}`));
  const lines = logLines({
    reached,
    geometry: geometry
      ? { width: geometry.width, height: geometry.height, pointCount: geometry.points.length / 2 }
      : null,
    readings,
    skin: summary?.skin ?? null,
  });

  return (
    <div>
      {stalled && (
        <div className="mb-6 border-l-2 border-accent pl-4" data-testid="scan-stalled">
          <p role="alert" className="text-lg">
            {t("analyze.status.stalled")}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button type="button" onClick={stalled.onRetry} className={BUTTON_PRIMARY}>
              {t("analyze.failed.retry")}
            </button>
            <button type="button" onClick={stalled.onChooseAnother} className={BUTTON_TEXT}>
              {t("analyze.another")}
            </button>
          </div>
        </div>
      )}
      <p
        aria-hidden="true"
        key={active}
        className="tm-rise font-display text-[1.75rem] leading-tight"
      >
        {stepName(active)}
      </p>
      <div aria-hidden="true" className="mt-4 flex gap-1">
        {timeline.steps.map((s) => (
          <span key={s.step} className="h-1 flex-1 overflow-hidden bg-line">
            <span
              className="block h-full origin-left bg-ink"
              style={{ transform: `scaleX(${progressOf(s.step)})` }}
            />
          </span>
        ))}
      </div>
      {/* The newest thing comes first, so each arrives where the eye already is. */}
      {summary && reached.has("read") && (
        <div className="tm-enter mt-6">
          <PhotoReadingView summary={summary} />
        </div>
      )}
      {readings && reached.has("sample") && (
        <div className="tm-enter mt-6 border-t border-ink pt-4">
          <p className="eyebrow">{t("analyze.scan.plot.title")}</p>
          <div className="mt-3">
            <RegionSwatches readings={readings} />
            <AbPlot readings={readings} />
          </div>
        </div>
      )}
      <ol className="mt-6 grid gap-x-6 gap-y-1.5 sm:grid-cols-2" data-testid="scan-steps">
        {timeline.steps.map((s) => (
          <li
            key={s.step}
            data-state={s.state}
            aria-current={s.state === "active" ? "step" : undefined}
            className={`flex items-center gap-3 text-[0.875rem] ${s.state === "pending" ? "text-muted" : "text-ink"}`}
          >
            <span
              aria-hidden="true"
              className={`block size-2 shrink-0 border border-ink transition-colors duration-500 ${s.state === "done" ? "bg-ink" : s.state === "active" ? "bg-ink/40 motion-safe:animate-pulse" : "border-line"}`}
            />
            {stepName(s.step)}
          </li>
        ))}
      </ol>
      {/* One polite live region: the current step, the one-time download note, the slow note. */}
      <div role="status">
        <span className="sr-only">{timeline.complete ? "" : `${stepName(active)}…`}</span>
        {active === "load" && !timeline.complete && (
          <p className="mt-3 text-sm text-muted">
            {t("analyze.status.download", { size: MODEL_DOWNLOAD_MB })}
          </p>
        )}
        {slow && !stalled && (
          <p className="mt-3 border-l-2 border-accent pl-3 text-sm">{t("analyze.status.slow")}</p>
        )}
      </div>

      <ol
        aria-hidden="true"
        data-testid="scan-log"
        className="mt-8 space-y-0.5 border-t border-line pt-3 text-[0.8125rem] text-muted tabular-nums"
      >
        {lines.map((line) => (
          <li key={`${line.key}-${line.keyParams?.region ?? ""}`} className="tm-rise">
            {t(key(line.key), {
              ...line.params,
              ...(line.keyParams?.region ? { region: t(key(line.keyParams.region)) } : {}),
              ...(line.key === "analyze.scan.log.hue" ? { neutral: HUE_NEUTRAL_CENTRE_DEG } : {}),
            })}
          </li>
        ))}
      </ol>
      <p className="mt-4 flex items-center gap-2 text-sm text-muted">
        <LockIcon className="shrink-0 text-accent" />
        {t("analyze.status.onDevice")}
      </p>
    </div>
  );
}

const REGION_TAGS: readonly RegionName[] = ["forehead", "rightCheek", "leftCheek"];

/**
 * How far each tag sits from its region's middle: the cheek tags lean outwards (the person's right
 * cheek is on the left of the photo), so long names don't run into each other on a phone.
 */
const TAG_SHIFT: Record<RegionName, string> = {
  forehead: "-translate-x-1/2",
  rightCheek: "-translate-x-3/4",
  leftCheek: "-translate-x-1/4",
};

/** Each sampled region's name, set on the photo at the region's middle. */
function RegionTags({ geometry, covered }: { geometry: ScanGeometry; covered: RegionName[] }) {
  const t = useT();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {REGION_TAGS.map((name, i) => {
        const poly = geometry.regions[name];
        if (poly.length < 6) return null;
        let x = 0;
        let y = 0;
        for (let p = 0; p < poly.length; p += 2) {
          x += poly[p]!;
          y += poly[p + 1]!;
        }
        const n = poly.length / 2;
        return (
          <span
            key={name}
            className={`tm-rise absolute -translate-y-1/2 ${TAG_SHIFT[name]} bg-white px-2 py-1 text-[0.6875rem] font-medium tracking-[0.1em] whitespace-nowrap text-[#151413] uppercase ${covered.includes(name) ? "opacity-60 line-through" : ""}`}
            style={{
              left: `${(x / n) * 100}%`,
              top: `${(y / n) * 100}%`,
              animationDelay: `${i * 220}ms`,
            }}
          >
            {t(key(`analyze.scan.regions.${name}`))}
          </span>
        );
      })}
    </div>
  );
}

/** Four corner marks around the photo, as on the stage it was chosen on. */
function Corners() {
  const corner = "pointer-events-none absolute size-6 border-ink";
  return (
    <span aria-hidden="true">
      <span className={`${corner} -top-2 -left-2 border-t border-l`} />
      <span className={`${corner} -top-2 -right-2 border-t border-r`} />
      <span className={`${corner} -bottom-2 -left-2 border-b border-l`} />
      <span className={`${corner} -right-2 -bottom-2 border-r border-b`} />
    </span>
  );
}
