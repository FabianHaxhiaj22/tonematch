/**
 * Message protocol between the main thread and src/workers/landmarker.worker.ts.
 * Only plain, structured-cloneable data crosses the boundary (plus the transferred ImageBitmap of
 * the dev-only `detect` request, or the photo File of `analyse`).
 */

import type { CalibrationOutcome, CalibrationPoint } from "@/lib/analysis/calibration";
import type { FlatMatrix } from "@/lib/analysis/matrix";
import type { PhotoAnalysis } from "@/lib/analysis/pipeline";
import type { PreviewCheck } from "@/lib/camera";
import type { AnalysisStage } from "@/lib/scan/steps";
import type { ScanGeometry } from "@/lib/scan/geometry";
import type { ScanReadings } from "@/lib/scan/readings";

export { ANALYSIS_STAGES, type AnalysisStage } from "@/lib/scan/steps";

/** One landmark, normalised: x and y in [0, 1] of image width/height; z is relative depth. */
export type Landmark = { x: number; y: number; z: number };

export type FaceResult = {
  /** 478 landmarks per face (SPEC §6.2). */
  landmarks: Landmark[];
  /** Facial transformation matrix (canonical face → detected face), 4×4, column-major data. */
  matrix: FlatMatrix | null;
};

/** Dev-only (/dev/landmarks): landmarks for an image the page keeps. */
export type DetectRequest = { type: "detect"; id: number; image: ImageBitmap };

/**
 * The app's analysis (M6b): the worker decodes the photo (EXIF orientation applied), downscales
 * it, finds the face, checks quality and samples the skin. Only numbers come back; the pixels
 * never leave the worker and are dropped when it finishes.
 */
export type AnalyseRequest = { type: "analyse"; id: number; photo: Blob };

/**
 * Live camera hints (M7): a small preview frame (transferred; closed by the worker) is checked
 * for the face and the light. Only codes and a few numbers come back (PreviewCheck).
 */
export type PreviewRequest = { type: "preview"; id: number; frame: ImageBitmap };

/**
 * White-paper calibration (M7): the photo still held by the page is decoded and prepared as for
 * `analyse`, the patch at `point` (fractions of the photo) is measured and the photo is analysed
 * again with its gains. Numbers only come back.
 */
export type CalibrateRequest = {
  type: "calibrate";
  id: number;
  photo: Blob;
  point: CalibrationPoint;
};

export type WorkerRequest = DetectRequest | AnalyseRequest | PreviewRequest | CalibrateRequest;

export type DetectResponse = {
  type: "result";
  id: number;
  faces: FaceResult[];
  imageWidth: number;
  imageHeight: number;
  /** Time spent in detect(), ms (excludes model load). */
  detectMs: number;
  /** Time spent loading WASM + model on first use, ms (0 when already loaded). */
  initMs: number;
};

export type ProgressMessage = { type: "progress"; id: number; stage: AnalysisStage };

/**
 * The scan panel's drawing (M7.5b, D-043), posted as soon as exactly one face is found: landmark
 * positions, mesh lines and region outlines, as fractions of the photo. Numbers only, never
 * pixels. Not sent for no face or several faces (no mesh is drawn over anyone else). The page
 * keeps it in memory only (src/store/scan.ts) and clears it with the photo.
 */
export type ScanMessage = { type: "scan"; id: number; geometry: ScanGeometry };

export type AnalyseResponse = {
  type: "analysis";
  id: number;
  analysis: PhotoAnalysis;
  /** Size the photo was analysed at (after orientation and downscaling). */
  width: number;
  height: number;
  /**
   * The scan panel's numbers (M7.5b): region colours and kept-pixel counts, a few sampled
   * colours per region, head angles, cast strength. Null when no skin sample was taken (no face
   * or several faces). Memory only on the page, cleared with the photo.
   */
  readings: ScanReadings | null;
};

/** `decode`: the browser couldn't read the photo. `model`: the WASM or model didn't load. */
export type WorkerErrorCode = "decode" | "model" | "unknown";

export type ErrorResponse = { type: "error"; id: number; code: WorkerErrorCode; message: string };

export type PreviewResponse = { type: "preview"; id: number; check: PreviewCheck };

export type CalibrateResponse = { type: "calibration"; id: number; outcome: CalibrationOutcome };

export type WorkerResponse =
  | DetectResponse
  | AnalyseResponse
  | PreviewResponse
  | CalibrateResponse
  | ProgressMessage
  | ScanMessage
  | ErrorResponse;
