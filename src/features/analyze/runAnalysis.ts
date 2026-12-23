/**
 * Runs one photo analysis (M6b-1) and keeps the stores in step. Lives outside React on purpose:
 * Next 16 keeps visited routes mounted but hidden (React <Activity>), and hiding a route tears
 * down its effects, so a component-owned analysis would be cut off when the user glances at
 * another page.
 *
 * Privacy (SPEC §5): the photo File goes to the worker and numbers come back. A blocked or
 * unreadable photo is released at once; a usable one is kept only for the optional white-paper
 * step that follows on the same screen and is released when that step ends or the user leaves
 * /analyze (M7, D-042). A failed *load* keeps it, so "Try again" doesn't make the user pick it again.
 */
import type { CalibrationOutcome, CalibrationPoint } from "@/lib/analysis/calibration";
import type { PhotoSummary } from "@/lib/analysis/score";
import type { PreviewCheck } from "@/lib/camera";
import type { ScanGeometry } from "@/lib/scan/geometry";
import { useAnalysisStore } from "@/store/analysis";
import { useFlowStore, type FlowPhoto } from "@/store/flow";
import { useScanStore } from "@/store/scan";
import type { AnalysisStage } from "@/workers/landmarker.protocol";
import { SCAN_STALLED_MS, SLOW_LOAD_MS } from "./config";
import { LandmarkerClient, LandmarkerError, type AnalysisResult } from "./landmarkerClient";

/** What the photo step needs from the worker client (a fake in unit tests). */
export type Analyser = {
  analyse: (
    photo: Blob,
    onProgress: (stage: AnalysisStage) => void,
    onScan?: (geometry: ScanGeometry) => void,
  ) => Promise<AnalysisResult>;
  /** Live camera hint for a small preview frame (M7). */
  preview: (frame: ImageBitmap) => Promise<PreviewCheck>;
  /** White-paper calibration of the held photo at a tapped point (M7). */
  calibrate: (photo: Blob, point: CalibrationPoint) => Promise<CalibrationOutcome>;
  /** Stop the worker; the next request starts a fresh one. */
  dispose?: () => void;
};

let client: Analyser | null = null;

/** The one worker client of this page (created on first use), shared by analysis, camera hints and calibration. */
export function getAnalyser(): Analyser {
  client ??= new LandmarkerClient();
  return client;
}
/** Only the latest run may write to the stores. */
let generation = 0;

/** Tests swap in a fake analyser; `null` goes back to the real worker client. */
export function setAnalyserForTests(fake: Analyser | null): void {
  client = fake;
}

/**
 * Analyse `photo` unless an analysis is already running or finished. Resolves when done; never
 * rejects (failures go to the analysis store).
 */
export async function runAnalysis(photo: FlowPhoto): Promise<void> {
  const analysis = useAnalysisStore.getState();
  if (analysis.phase.status !== "idle") return;
  const run = ++generation;
  // Stale if a newer run started, or the photo was replaced or cleared meanwhile.
  const current = () => run === generation && useFlowStore.getState().photo === photo;
  let slowTimer: ReturnType<typeof setTimeout> | undefined;

  analysis.start();
  useScanStore.getState().start(performance.now());
  const stallTimer = setTimeout(
    () => current() && useAnalysisStore.getState().markStalled(),
    SCAN_STALLED_MS,
  );
  try {
    const onScan = (geometry: ScanGeometry) => {
      if (current()) useScanStore.getState().setGeometry(geometry);
    };
    const result = await getAnalyser().analyse(
      photo.file,
      (stage) => {
        if (!current()) return;
        useScanStore.getState().stage(stage, performance.now());
        useAnalysisStore.getState().setStage(stage);
        clearTimeout(slowTimer);
        if (stage === "loading-model") {
          slowTimer = setTimeout(
            () => current() && useAnalysisStore.getState().markSlow(),
            SLOW_LOAD_MS,
          );
        }
      },
      onScan,
    );
    if (!current()) return;
    const { analysis: outcome, width, height, readings } = result;
    useScanStore.getState().finish(readings, performance.now());
    useAnalysisStore.getState().finish(outcome, { width, height });
    // A blocked photo is released now. A usable one stays for the optional white-paper step and
    // is released when that step ends (finishPhotoStep) or the user leaves /analyze (M7, D-042).
    if (outcome.kind === "blocked") useFlowStore.getState().clearPhoto();
  } catch (err) {
    if (!current()) return;
    const decode = err instanceof LandmarkerError && err.code === "decode";
    useAnalysisStore.getState().fail(decode ? "decode" : "load");
    // An unreadable photo can't be retried, so release it; keep it after a load failure.
    if (decode) useFlowStore.getState().clearPhoto();
  } finally {
    clearTimeout(slowTimer);
    clearTimeout(stallTimer);
  }
}

/**
 * End the photo step (M7): keep the calibrated summary if there is one, then release the photo.
 * Called by "Use these colours" and "Skip this step".
 */
export function finishPhotoStep(calibrated?: PhotoSummary): void {
  if (calibrated) useAnalysisStore.getState().applyCalibration(calibrated);
  useFlowStore.getState().clearPhoto();
}

/**
 * "Try again" after a failed load or on a scan that is taking too long: a fresh worker, back to
 * idle, then analyse the kept photo.
 */
export function retryAnalysis(): void {
  const photo = useFlowStore.getState().photo;
  if (!photo) return;
  getAnalyser().dispose?.();
  useScanStore.getState().clear();
  useAnalysisStore.getState().reset();
  void runAnalysis(photo);
}

/** "Choose another photo" while a scan is still running: stop its worker, then forget the photo. */
export function abandonAnalysis(): void {
  getAnalyser().dispose?.();
  useFlowStore.getState().chooseAnother();
}

/**
 * The user has left /analyze: cancel whatever is running and release the photo and the scan data at
 * once. A finished result (numbers only) is kept; an unfinished one is forgotten. Anything still on
 * its way (a file being checked, a camera frame being encoded, a worker reply) is thrown away.
 */
export function leavePhotoPage(): void {
  const flow = useFlowStore.getState();
  useFlowStore.setState({ departures: flow.departures + 1 });
  if (!flow.photo) return;
  getAnalyser().dispose?.(); // the worker may be holding the photo
  const { status } = useAnalysisStore.getState().phase;
  if (status === "done" || status === "review") flow.clearPhoto();
  else flow.chooseAnother();
}
