"use client";

import { useId, useState, type KeyboardEvent, type MouseEvent } from "react";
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
import { useFlowStore, type FlowPhoto } from "@/store/flow";
import { getAnalyser } from "./runAnalysis";
import type { PhotoTarget } from "./scan/ScanPanel";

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

/** The line above the photo: on a phone the panel that says it in full is off screen. */
function noteFor(state: StepState): MessageKey {
  switch (state.name) {
    case "checking":
      return "analyze.calibrate.checking";
    case "rejected":
      return state.message;
    case "measured":
      return "analyze.calibrate.corrected";
    default:
      return "analyze.calibrate.banner";
  }
}

const CENTRE: CalibrationPoint = { x: 0.5, y: 0.5 };

/**
 * Optional white-paper calibration (M7, SPEC §6.3, D-042), shown after a usable analysis while
 * the photo is still held. The user taps the white sheet in the photo (keyboard: arrow keys move
 * a marker, Enter checks it); the worker measures that patch and analyses the photo again with
 * the white-balance gains, and the page shows the paper and the skin before and after. "Use these
 * colours" keeps the calibrated result, "Skip: no paper in my photo" the first one; both release
 * the photo.
 *
 * The photo is the stage beside this step, so the tap handling lives in `useCalibration` (handed
 * to the stage) and the words and buttons in `CalibrationPanel`.
 *
 * The two never share a place (D-046): Skip is always the same outline button, and Use is always
 * there beside it, disabled until a tap is accepted. Before, the primary button turned from "Skip
 * this step" into "Use these colours" after any accepted tap, so a stray tap on the photo followed
 * by a click where Skip had been corrected the colours without the user meaning to. "Undo, I
 * didn't mean to tap" clears an accepted tap.
 */
export function useCalibration(photo: FlowPhoto | null, summary: PhotoSummary | null) {
  // Tied to the photo it belongs to, so another photo never shows an earlier tap.
  const [held, setHeld] = useState<{
    url: string;
    state: StepState;
    marker: CalibrationPoint | null;
  } | null>(null);
  const own = photo && held?.url === photo.url ? held : null;
  const state: StepState = own?.state ?? { name: "idle" };
  const marker = own?.marker ?? null;
  const describedBy = useId();
  // The photo button, kept so that "Undo" can give it focus back.
  const [button, attach] = useState<HTMLButtonElement | null>(null);

  const set = (next: StepState, at: CalibrationPoint | null = marker) => {
    if (photo) setHeld({ url: photo.url, state: next, marker: at });
  };

  function undo() {
    set({ name: "idle" }, null);
    // The Undo button goes away with the comparison: keep focus on the step, on the photo.
    button?.focus();
  }

  async function measure(point: CalibrationPoint) {
    if (!photo || !summary) return;
    set({ name: "checking" }, point);
    try {
      const result = await getAnalyser().calibrate(photo.file, point);
      // The photo was released while it was being measured: throw the measurement away.
      if (useFlowStore.getState().photo !== photo) return;
      if (!result.ok) {
        set({ name: "rejected", message: REJECTION[result.reason] }, point);
        return;
      }
      set(
        {
          name: "measured",
          summary: result.summary,
          swatches: calibrationSwatches(
            result.patchMean,
            result.gains,
            summary.skin,
            result.summary.skin,
          ),
        },
        point,
      );
    } catch {
      if (useFlowStore.getState().photo !== photo) return;
      set({ name: "rejected", message: REJECTION.failed }, point);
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
    set(state.name === "checking" ? state : { name: "idle" }, next);
  }

  const target: PhotoTarget = { note: noteFor(state), marker, describedBy, onClick, onKeyDown };
  return {
    state,
    target,
    /** Callback ref for the photo button. */
    attach,
    undo,
    /** The calibrated summary while its before/after is shown, else null. */
    preview: state.name === "measured" ? state.summary : null,
  };
}

export function CalibrationPanel({
  calibration: { state, target, undo },
  onUse,
  onSkip,
  onChooseAnother,
}: {
  calibration: ReturnType<typeof useCalibration>;
  onUse: (calibrated: PhotoSummary) => void;
  onSkip: () => void;
  onChooseAnother: () => void;
}) {
  const t = useT();
  return (
    <div>
      {/* The step's own block, in ink, so it can't be mistaken for part of the report. */}
      <div className="tm-night p-6">
        <p className="font-display text-[1.375rem] leading-snug">{t("analyze.calibrate.intro")}</p>
        <p id={target.describedBy} className="mt-3 text-muted">
          {t("analyze.calibrate.howTo")}
        </p>

        <div role="status" className="mt-3">
          {state.name === "checking" && <p>{t("analyze.calibrate.checking")}</p>}
          {state.name === "rejected" && (
            <p className="tm-rise border-l-2 border-accent pl-3">{t(state.message)}</p>
          )}
          {state.name === "measured" && (
            <p className="sr-only">{t("analyze.calibrate.corrected")}</p>
          )}
        </div>

        {state.name === "measured" && (
          <figure className="tm-enter mt-2">
            <figcaption className="eyebrow">{t("analyze.calibrate.compare")}</figcaption>
            <dl className="mt-3 grid grid-cols-2 gap-4">
              <SwatchPair
                label={t("analyze.calibrate.paper")}
                before={state.swatches.paperBefore}
                after={state.swatches.paperAfter}
              />
              <SwatchPair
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

        <div className="mt-5 grid grid-cols-2 items-stretch gap-3">
          <button type="button" onClick={onSkip} className={`${BUTTON_OUTLINE} !px-3 text-center`}>
            {t("analyze.calibrate.skip")}
          </button>
          <button
            type="button"
            disabled={state.name !== "measured"}
            onClick={() => {
              if (state.name === "measured") onUse(state.summary);
            }}
            className={`${BUTTON_PRIMARY} !px-3 text-center`}
          >
            {t("analyze.calibrate.use")}
          </button>
        </div>
      </div>
      <button type="button" onClick={onChooseAnother} className={`${BUTTON_TEXT} mt-4`}>
        {t("analyze.another")}
      </button>
    </div>
  );
}

function SwatchPair({ label, before, after }: { label: string; before: string; after: string }) {
  const t = useT();
  return (
    <div>
      <dt className="text-sm">{label}</dt>
      <dd className="mt-2 grid grid-cols-2 text-[0.8125rem] text-muted">
        {(
          [
            ["before", before],
            ["after", after],
          ] as const
        ).map(([when, colour]) => (
          <span key={when} className="flex flex-col gap-1.5">
            <span aria-hidden="true" className="block h-12" style={{ background: colour }} />
            {t(`analyze.calibrate.${when}`)}
          </span>
        ))}
      </dd>
    </div>
  );
}
