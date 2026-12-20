"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CONTAINER, CONTAINER_NARROW } from "@/components/layout/container";
import { FlowSteps } from "@/components/layout/FlowSteps";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { Reveal } from "@/components/motion/Reveal";
import { BUTTON_PRIMARY, BUTTON_TEXT } from "@/components/ui/buttons";
import { CameraCapture } from "@/features/camera/CameraCapture";
import { GuessCard } from "@/features/guess/GuessCard";
import { PhotoPicker } from "@/features/photo/PhotoPicker";
import { PhotoTips } from "@/features/photo/PhotoTips";
import { useFileDrag } from "@/features/photo/useFileDrag";
import { usePhotoIntake } from "@/features/photo/usePhotoIntake";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import type { PhotoSummary } from "@/lib/analysis/score";
import { useAnalysisStore, type AnalysisPhase } from "@/store/analysis";
import { useFlowStore, type FlowPhoto } from "@/store/flow";
import { useScanStore } from "@/store/scan";
import { CalibrationStep } from "./CalibrationStep";
import { OvalGuide } from "./OvalGuide";
import { BlockedReport, CheckOutcome, DoneReport, WarningsReport } from "./QualityReport";
import { finishPhotoStep, retryAnalysis, runAnalysis } from "./runAnalysis";
import { ScanPanel } from "./scan/ScanPanel";
import { ScanSummary } from "./scan/ScanReadings";

/** What /analyze shows, from the photo (if still held) and the analysis phase. */
type View =
  | { name: "pick" }
  | { name: "analysing"; photo: FlowPhoto; phase: AnalysisPhase }
  | { name: "loadFailed" }
  | { name: "decodeFailed" }
  | { name: "blocked"; phase: Extract<AnalysisPhase, { status: "blocked" }> }
  | { name: "review"; phase: Extract<AnalysisPhase, { status: "review" }> }
  /** A usable result while the photo is still held: the optional white-paper step (M7). */
  | { name: "calibrate"; photo: FlowPhoto; phase: Extract<AnalysisPhase, { status: "done" }> }
  | { name: "done"; phase: Extract<AnalysisPhase, { status: "done" }> };

/**
 * `played`: the scan panel has finished (or was skipped). Until then a result with the photo
 * still held keeps showing the panel (M7.5b), so the scan plays out before the report.
 */
function viewFor(photo: FlowPhoto | null, phase: AnalysisPhase, played: boolean): View {
  if (photo && !played && (phase.status === "review" || phase.status === "done")) {
    return { name: "analysing", photo, phase };
  }
  switch (phase.status) {
    case "blocked":
      return { name: "blocked", phase };
    case "review":
      return { name: "review", phase };
    case "done":
      return photo ? { name: "calibrate", photo, phase } : { name: "done", phase };
    case "failed":
      return { name: phase.reason === "decode" || !photo ? "decodeFailed" : "loadFailed" };
    default:
      return photo ? { name: "analysing", photo, phase } : { name: "pick" };
  }
}

/**
 * The views that keep the stage on the left: the picker, and everything that can go wrong before
 * the scan. The stage stays put and the message changes beside it, so an error never jumps to a
 * different layout.
 */
const STAGE_VIEWS: readonly View["name"][] = ["pick", "loadFailed", "decodeFailed", "blocked"];

const TITLES: Record<View["name"], MessageKey> = {
  pick: "analyze.emptyTitle",
  analysing: "analyze.scan.title",
  loadFailed: "analyze.failed.loadTitle",
  decodeFailed: "analyze.failed.decodeTitle",
  blocked: "analyze.report.blockedTitle",
  review: "analyze.report.reviewTitle",
  calibrate: "analyze.calibrate.title",
  done: "analyze.done.title",
};

/**
 * /analyze, the photo step (M6b-1). With a photo it runs the analysis in the worker (status
 * messages), then shows the quality report: blocking issues → "Choose another photo"; warnings →
 * "Analyse anyway" or another photo; passed → on to the questions. The photo is released as soon
 * as it's analysed, so coming back here says it was analysed and removed. Without a photo or a
 * result it shows the picker.
 */
export function PhotoStep() {
  const t = useT();
  const router = useRouter();
  const photo = useFlowStore((s) => s.photo);
  const chooseAnother = useFlowStore((s) => s.chooseAnother);
  const phase = useAnalysisStore((s) => s.phase);
  const acceptWarnings = useAnalysisStore((s) => s.acceptWarnings);
  const played = useScanStore((s) => s.played);
  const readings = useScanStore((s) => s.readings);
  const view = viewFor(photo, phase, played);
  const intake = usePhotoIntake();
  const dragging = useFileDrag(view.name === "pick", intake.take);
  const withStage = STAGE_VIEWS.includes(view.name);
  // The calibrated summary while the white-paper step shows its before/after (M7.5b).
  // Tied to the photo it belongs to, so another photo never shows an earlier preview.
  const [preview, setPreview] = useState<{ url: string; summary: PhotoSummary } | null>(null);

  // Start analysing a newly chosen photo (runAnalysis ignores repeats while one is running).
  useEffect(() => {
    if (photo && phase.status === "idle") void runAnalysis(photo);
  }, [photo, phase.status]);

  // When the view changes, move focus to its heading; animate only views that appear later
  // (the first paint, server-rendered, must never start invisible).
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [initialView] = useState(view.name);
  const appear = view.name !== initialView;
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [view.name]);

  // With the photo still held, "Analyse anyway" leads to the white-paper step; without it
  // (released meanwhile), straight to the questions as before.
  function analyseAnyway() {
    acceptWarnings();
    if (!photo) router.push("/quiz");
  }

  function finish(calibrated?: PhotoSummary) {
    finishPhotoStep(calibrated);
    router.push("/quiz");
  }

  return (
    <MotionRoot>
      <FlowSteps current="photo" />
      <div
        className={`${view.name === "analysing" || withStage ? CONTAINER : CONTAINER_NARROW} py-12 md:py-20`}
        // The size the worker analysed (after EXIF orientation and downscaling), for e2e tests:
        // a sideways photo is still detected, so only the size shows orientation was applied.
        data-analysed-size={
          "size" in phase ? `${phase.size.width}x${phase.size.height}` : undefined
        }
      >
        <div className={withStage ? "grid gap-x-20 lg:grid-cols-2" : undefined}>
          {withStage && (
            <OvalGuide
              state={dragging ? "drag" : view.name !== "pick" || intake.error ? "error" : "idle"}
            />
          )}
          <div className="min-w-0">
            <p className="eyebrow text-accent">{t("analyze.eyebrow")}</p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-3 mb-8 font-display text-[clamp(2.5rem,6vw,4rem)] leading-none font-normal focus:outline-none"
            >
              {t(TITLES[view.name])}
            </h1>

            <Reveal key={view.name} appear={appear}>
              {view.name === "pick" && (
                <>
                  <PhotoPicker intake={intake} dragging={dragging} />
                  <div className="mt-3">
                    <CameraCapture />
                  </div>
                  <GuessCard className="mt-6" />
                  <PhotoTips className="mt-3" />
                </>
              )}

              {view.name === "analysing" && (
                <ScanPanel
                  photo={view.photo}
                  slow={view.phase.status === "running" && view.phase.slow}
                  summary={"summary" in view.phase ? view.phase.summary : null}
                />
              )}

              {view.name === "loadFailed" && (
                <>
                  <p className="border-l-2 border-accent pl-4 text-lg">
                    {t("analyze.failed.load")}
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                    <button type="button" onClick={retryAnalysis} className={BUTTON_PRIMARY}>
                      {t("analyze.failed.retry")}
                    </button>
                    <button type="button" onClick={chooseAnother} className={BUTTON_TEXT}>
                      {t("analyze.another")}
                    </button>
                  </div>
                </>
              )}

              {view.name === "decodeFailed" && (
                <>
                  <p className="border-l-2 border-accent pl-4 text-lg">
                    {t("analyze.failed.decode")}
                  </p>
                  <div className="mt-8">
                    <button type="button" onClick={chooseAnother} className={BUTTON_PRIMARY}>
                      {t("analyze.another")}
                    </button>
                  </div>
                </>
              )}

              {view.name === "blocked" && (
                <>
                  <BlockedReport reason={view.phase.reason} onChooseAnother={chooseAnother} />
                  <PhotoTips className="mt-10" />
                </>
              )}

              {view.name === "review" && photo && (
                <div className="mb-8">
                  <ScanSummary summary={view.phase.summary} readings={readings} />
                </div>
              )}
              {view.name === "review" && (
                <WarningsReport
                  warnings={view.phase.warnings}
                  onAnalyseAnyway={analyseAnyway}
                  onChooseAnother={chooseAnother}
                  photoHeld={photo !== null}
                />
              )}

              {view.name === "calibrate" && (
                <>
                  <CheckOutcome accepted={view.phase.warnings.length > 0} />
                  <div className="mt-8">
                    <ScanSummary
                      summary={
                        preview?.url === view.photo.url ? preview.summary : view.phase.summary
                      }
                      readings={readings}
                    />
                  </div>
                  <div className="mt-8">
                    <CalibrationStep
                      photo={view.photo}
                      summary={view.phase.summary}
                      onUse={finish}
                      onSkip={() => finish()}
                      onChooseAnother={chooseAnother}
                      onPreview={(summary) =>
                        setPreview(summary ? { url: view.photo.url, summary } : null)
                      }
                    />
                  </div>
                </>
              )}

              {view.name === "done" && (
                <>
                  <DoneReport
                    accepted={view.phase.warnings.length > 0}
                    calibrated={view.phase.summary.evidence.calibrated}
                  />
                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                    <Link href="/quiz" className={BUTTON_PRIMARY}>
                      {t("analyze.next")}
                    </Link>
                    <button type="button" onClick={chooseAnother} className={BUTTON_TEXT}>
                      {t("analyze.another")}
                    </button>
                  </div>
                </>
              )}
            </Reveal>
          </div>
        </div>
      </div>
    </MotionRoot>
  );
}
