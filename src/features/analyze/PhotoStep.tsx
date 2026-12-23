"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FlowSteps } from "@/components/layout/FlowSteps";
import { MotionRoot } from "@/components/motion/MotionRoot";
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
import { contrastRatio, labToSrgb, rgbToHex } from "@/lib/color";
import { useAnalysisStore, type AnalysisPhase } from "@/store/analysis";
import { useFlowStore, type FlowPhoto } from "@/store/flow";
import { useScanStore } from "@/store/scan";
import { CalibrationPanel, useCalibration } from "./CalibrationStep";
import { OvalGuide } from "./OvalGuide";
import { BlockedReport, CheckOutcome, DoneReport, WarningsReport } from "./QualityReport";
import { abandonAnalysis, finishPhotoStep, retryAnalysis, runAnalysis } from "./runAnalysis";
import { ScanPanel } from "./scan/ScanPanel";
import { ScanSummary } from "./scan/ScanReadings";
import { Split } from "./Split";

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
 * /analyze, the photo step (M6b-1). Every screen is the same split layout: a stage on the left,
 * the words on the right. With a photo it runs the analysis in the worker (the scan), then shows
 * the quality report: blocking issues → "Choose another photo"; warnings → "Analyse anyway" or
 * another photo; passed → the optional white-paper step and on to the questions. The photo is
 * released as soon as it has been used, so coming back here says it was analysed and removed.
 * Without a photo or a result it shows the picker.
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
  const calibration = useCalibration(photo, "summary" in phase ? phase.summary : null);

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
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo?.({ top: 0, behavior: "instant" });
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

  const header = (
    <header key={`head-${view.name}`} className={`mb-6 ${appear ? "tm-enter" : ""}`}>
      <p className="eyebrow text-muted">{t("analyze.eyebrow")}</p>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className={`mt-3 font-normal focus:outline-none ${view.name === "calibrate" ? "display-section" : "display-headline"}`}
      >
        {t(TITLES[view.name])}
      </h1>
    </header>
  );
  const body = (children: ReactNode) => (
    <div key={`body-${view.name}`} className={appear ? "tm-enter" : undefined}>
      {children}
    </div>
  );

  const report = view.name === "review" && (
    <>
      <div>
        <WarningsReport
          warnings={view.phase.warnings}
          onAnalyseAnyway={analyseAnyway}
          onChooseAnother={chooseAnother}
          photoHeld={photo !== null}
        />
      </div>
      {photo && (
        <div className="mt-12">
          <ScanSummary summary={view.phase.summary} readings={readings} />
        </div>
      )}
    </>
  );

  let screen: ReactNode;
  if (photo && (view.name === "analysing" || view.name === "review" || view.name === "calibrate")) {
    // One element for the three, so the photo stays where it is from the scan to the paper.
    screen = (
      <ScanPanel
        key={photo.url}
        photo={photo}
        playing={view.name === "analysing"}
        slow={phase.status === "running" && phase.slow}
        stalled={
          phase.status === "running" && phase.stalled
            ? { onRetry: retryAnalysis, onChooseAnother: abandonAnalysis }
            : undefined
        }
        summary={"summary" in phase ? phase.summary : null}
        header={header}
        target={view.name === "calibrate" ? calibration.target : undefined}
        targetRef={calibration.attach}
      >
        {view.name === "review" && body(report)}
        {view.name === "calibrate" &&
          body(
            <>
              <div className="mb-4">
                <CheckOutcome accepted={view.phase.warnings.length > 0} />
              </div>
              <CalibrationPanel
                calibration={calibration}
                onUse={finish}
                onSkip={() => finish()}
                onChooseAnother={chooseAnother}
              />
              <div className="mt-12">
                <ScanSummary
                  summary={calibration.preview ?? view.phase.summary}
                  readings={readings}
                />
              </div>
            </>,
          )}
      </ScanPanel>
    );
  } else {
    const summary = "summary" in phase ? phase.summary : null;
    screen = (
      <Split
        {...(summary ? skinStage(summary) : {})}
        stage={
          summary ? (
            <SkinField hex={hexOf(summary)} label={t("results.hero.sampled")} />
          ) : (
            <OvalGuide
              state={dragging ? "drag" : view.name !== "pick" || intake.error ? "error" : "idle"}
            />
          )
        }
      >
        {header}
        {body(
          <>
            {view.name === "pick" && (
              <>
                <PhotoPicker intake={intake} dragging={dragging} />
                <div className="mt-8">
                  <CameraCapture />
                </div>
                <GuessCard className="mt-6" />
                <PhotoTips className="mt-3" />
              </>
            )}

            {view.name === "loadFailed" && (
              <>
                <p className="border-l-2 border-accent pl-4 text-lg">{t("analyze.failed.load")}</p>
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

            {report}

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
          </>,
        )}
      </Split>
    );
  }

  return (
    <MotionRoot>
      <FlowSteps current="photo" />
      <div
        // The size the worker analysed (after EXIF orientation and downscaling), for e2e tests:
        // a sideways photo is still detected, so only the size shows orientation was applied.
        data-analysed-size={
          "size" in phase ? `${phase.size.width}x${phase.size.height}` : undefined
        }
      >
        {screen}
      </div>
    </MotionRoot>
  );
}

const hexOf = (summary: PhotoSummary) => rgbToHex(labToSrgb(summary.skin));

/** The stage in the sampled colour, with whichever of black and white reads better on it. */
function skinStage(summary: PhotoSummary) {
  const hex = hexOf(summary);
  const ink = contrastRatio("#ffffff", hex) > contrastRatio("#000000", hex) ? "#fff" : "#000";
  return { stageStyle: { background: hex, color: ink } };
}

/** The sampled colour and its hex code, as the result page's left half shows them. */
function SkinField({ hex, label }: { hex: string; label: string }) {
  return (
    <div className="flex min-h-[30svh] flex-1 flex-col justify-between gap-8 px-6 py-8 md:px-12 lg:py-14">
      <p className="eyebrow">{label}</p>
      <p className="font-display text-[clamp(3rem,7vw,7rem)] leading-none tracking-[-0.03em] tabular-nums">
        {hex.toUpperCase()}
      </p>
    </div>
  );
}
