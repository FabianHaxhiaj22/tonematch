"use client";

import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { BUTTON_OUTLINE, BUTTON_PRIMARY, BUTTON_TEXT } from "@/components/ui/buttons";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import {
  calibrationSwatches,
  moveMarker,
  type CalibrationFailure,
  type CalibrationPoint,
  type CalibrationSwatches,
} from "@/lib/analysis/calibration";
import type { PhotoSummary } from "@/lib/analysis/score";
import type { FlowPhoto } from "@/store/flow";
import { getAnalyser } from "./runAnalysis";

type StepState =
  | { name: "idle" }
  | { name: "checking" }
  | { name: "measured"; swatches: CalibrationSwatches; summary: PhotoSummary }
  | { name: "rejected"; message: MessageKey };

const REJECTION: Record<CalibrationFailure | "failed", MessageKey> = {
  TOO_DARK: "analyze.calibrate.errors.dark",
  CLIPPED: "analyze.calibrate.errors.clipped",
  GAINS_OUT_OF_RANGE: "analyze.calibrate.errors.notPaper",
  OUTSIDE_IMAGE: "analyze.calibrate.errors.notPaper",
  ON_FACE: "analyze.calibrate.errors.onFace",
  BACKGROUND: "analyze.calibrate.errors.background",
  NOT_ANALYSED: "analyze.calibrate.errors.failed",
  failed: "analyze.calibrate.errors.failed",
};

const CENTRE: CalibrationPoint = { x: 0.5, y: 0.5 };

/**
 * Optional white-paper calibration (M7, SPEC §6.3, D-042), shown after a usable analysis while
 * the photo is still held. The user taps the white sheet in the photo (keyboard: arrow keys move
 * a marker, Enter checks it); the worker measures that patch and analyses the photo again with
 * the white-balance gains, and the page shows the paper and the skin before and after. "Use these
 * colours" keeps the calibrated result, "Skip: no paper in my photo" the first one; both release
 * the photo.
 *
 * The two never share a place (D-046): Skip is always the same outline button, and Use is always
 * there beside it, disabled until a tap is accepted. Before, the primary button turned from "Skip
 * this step" into "Use these colours" after any accepted tap, so a stray tap on the photo followed
 * by a click where Skip had been corrected the colours without the user meaning to. "Undo, I
 * didn't mean to tap" clears an accepted tap.
 */
export function CalibrationStep({
  photo,
  summary,
  onUse,
  onSkip,
  onChooseAnother,
  onPreview,
}: {
  photo: FlowPhoto;
  summary: PhotoSummary;
  onUse: (calibrated: PhotoSummary) => void;
  onSkip: () => void;
  onChooseAnother: () => void;
  /** The calibrated summary while its before/after is shown, else null (the scan card, M7.5b). */
  onPreview?: (calibrated: PhotoSummary | null) => void;
}) {
  const t = useT();
  const [state, setStepState] = useState<StepState>({ name: "idle" });
  const setState = (next: StepState) => {
    setStepState(next);
    onPreview?.(next.name === "measured" ? next.summary : null);
  };
  const [marker, setMarker] = useState<CalibrationPoint | null>(null);
  const instructionsId = useId();
  const photoRef = useRef<HTMLButtonElement>(null);

  function undo() {
    setMarker(null);
    setState({ name: "idle" });
    // The Undo button goes away with the comparison: keep focus on the step, on the photo.
    photoRef.current?.focus();
  }

  async function measure(point: CalibrationPoint) {
    setMarker(point);
    setState({ name: "checking" });
    try {
      const result = await getAnalyser().calibrate(photo.file, point);
      if (!result.ok) {
        setState({ name: "rejected", message: REJECTION[result.reason] });
        return;
      }
      setState({
        name: "measured",
        summary: result.summary,
        swatches: calibrationSwatches(
          result.patchMean,
          result.gains,
          summary.skin,
          result.summary.skin,
        ),
      });
    } catch {
      setState({ name: "rejected", message: REJECTION.failed });
    }
  }

  function onClick(e: MouseEvent<HTMLButtonElement>) {
    if (state.name === "checking") return;
    // A keyboard "click" (Enter/Space) has no pointer position: check the marker instead.
    if (e.detail === 0) {
      void measure(marker ?? CENTRE);
      return;
    }
    const img = e.currentTarget.querySelector("img");
    if (!img) return;
    const rect = img.getBoundingClientRect();
    void measure({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const next = moveMarker(marker ?? CENTRE, e.key);
    if (!next) return;
    e.preventDefault();
    setMarker(next);
    if (state.name !== "checking") setState({ name: "idle" });
  }

  return (
    <div>
      <p className="text-lg">{t("analyze.calibrate.intro")}</p>
      <p id={instructionsId} className="mt-2 text-muted">
        {t("analyze.calibrate.howTo")}
      </p>

      <button
        ref={photoRef}
        type="button"
        onClick={onClick}
        onKeyDown={onKeyDown}
        aria-describedby={instructionsId}
        aria-label={t("analyze.calibrate.photoLabel")}
        className="relative mt-5 block max-w-full cursor-crosshair rounded-card border border-line bg-surface p-2"
      >
        {/* A blob: URL of the user's own photo; next/image can't optimise it and needn't. */}
        <span className="relative block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.url}
            alt=""
            className="block max-h-[50vh] w-auto max-w-full"
            draggable={false}
          />
          {marker && (
            <span
              aria-hidden="true"
              data-testid="calibration-marker"
              className="pointer-events-none absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent shadow-[0_0_0_2px_var(--color-surface)]"
              style={{ left: `${marker.x * 100}%`, top: `${marker.y * 100}%` }}
            />
          )}
        </span>
      </button>

      <div role="status" className="mt-5 min-h-6">
        {state.name === "checking" && <p>{t("analyze.calibrate.checking")}</p>}
        {state.name === "rejected" && (
          <p className="border-l-2 border-accent pl-3">{t(state.message)}</p>
        )}
        {state.name === "measured" && <p className="sr-only">{t("analyze.calibrate.corrected")}</p>}
      </div>

      {state.name === "measured" && (
        <figure className="mt-2">
          <figcaption className="eyebrow text-accent">{t("analyze.calibrate.compare")}</figcaption>
          <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-4">
            <SwatchRow
              label={t("analyze.calibrate.paper")}
              before={state.swatches.paperBefore}
              after={state.swatches.paperAfter}
            />
            <SwatchRow
              label={t("analyze.calibrate.skin")}
              before={state.swatches.skinBefore}
              after={state.swatches.skinAfter}
            />
          </dl>
          <p className="mt-4 text-muted">{t("analyze.calibrate.result")}</p>
          <button type="button" onClick={undo} className={`${BUTTON_TEXT} mt-2`}>
            {t("analyze.calibrate.undo")}
          </button>
        </figure>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <button type="button" onClick={onSkip} className={BUTTON_OUTLINE}>
          {t("analyze.calibrate.skip")}
        </button>
        <button
          type="button"
          disabled={state.name !== "measured"}
          onClick={() => {
            if (state.name === "measured") onUse(state.summary);
          }}
          className={BUTTON_PRIMARY}
        >
          {t("analyze.calibrate.use")}
        </button>
        <button type="button" onClick={onChooseAnother} className={BUTTON_TEXT}>
          {t("analyze.another")}
        </button>
      </div>
    </div>
  );
}

function SwatchRow({ label, before, after }: { label: string; before: string; after: string }) {
  const t = useT();
  return (
    <>
      <dt className="text-sm">{label}</dt>
      <dd className="flex items-center gap-3 text-sm text-muted">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-10 rounded-control border border-line"
            style={{ background: before }}
          />
          {t("analyze.calibrate.before")}
        </span>
        <span aria-hidden="true">→</span>
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-10 rounded-control border border-line"
            style={{ background: after }}
          />
          {t("analyze.calibrate.after")}
        </span>
      </dd>
    </>
  );
}
