/// <reference lib="webworker" />
/**
 * Face Landmarker in a module Web Worker (SPEC §5), so the UI thread never blocks.
 *
 * Self-hosted files only (SPEC §4): WASM and model from the versioned /models/<version>/ folder
 * (src/lib/models; filled by `pnpm models:fetch`). No CDN.
 *
 * Worker type (open risk R-002, verified in M2): although the client asks for `type: "module"`,
 * Turbopack bootstraps workers as *classic* scripts (its turbopack-worker chunk loads the bundle
 * with importScripts). In a classic worker MediaPipe's importScripts() succeeds, so we must use
 * the classic WASM loader (vision_wasm_internal.js), whose `var ModuleFactory` becomes a worker
 * global: forVisionTasks(..., useModule = false). The ES-module loader fails there with
 * "Cannot use 'import.meta' outside a module". If Turbopack ever starts real module workers,
 * this fails loudly with MediaPipe's "ModuleFactory not set" error; switch USE_MODULE_LOADER.
 *
 * Requests:
 * - `analyse` (the app, M6b): photo File in → numbers out. Decoding, EXIF orientation,
 *   downscaling, landmarks, quality checks and skin sampling all happen here, so the pixels never
 *   reach the page. They are dropped when the request finishes (SPEC §5). For the scan panel
 *   (M7.5b) it also posts a `scan` message (landmark positions, mesh lines, region outlines)
 *   once one face is found, and adds the readings (region colours, a few sampled colours, head
 *   angles, cast strength) to the result: numbers only.
 * - `preview` (M7): a small camera frame in → the face and light checks behind the live hints.
 * - `calibrate` (M7): photo File + tapped point in → the white patch and a calibrated summary.
 * - `detect` (dev-only /dev/landmarks): landmarks for a bitmap the dev page keeps.
 *
 * Setup follows the official guide:
 * https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js
 */
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { calibratePhoto, type CalibrationPoint } from "@/lib/analysis/calibration";
import { analysePhotoParts } from "@/lib/analysis/pipeline";
import { buildSampledRegions } from "@/lib/analysis/regions";
import { checkPreviewFrame } from "@/lib/camera/preview";
import { ANALYSIS_MAX_LONG_SIDE_PX, fitLongSide } from "@/lib/image";
import { MODEL_PATHS } from "@/lib/models";
import { buildScanReadings } from "@/lib/scan/readings";
import { geometryBuffers, packPoints, packRegions, type ScanGeometry } from "@/lib/scan/geometry";
import { uniqueEdges } from "@/lib/scan/mesh";
import type {
  AnalysisStage,
  FaceResult,
  WorkerErrorCode,
  WorkerRequest,
  WorkerResponse,
} from "./landmarker.protocol";

/** Classic loader for Turbopack's classic worker bootstrap (see header comment). */
const USE_MODULE_LOADER = false;
/**
 * Detect up to 2 faces: we only need to know whether there is more than one (the quality gate
 * reports MULTIPLE_FACES, SPEC §6.1). Analysis uses a single face.
 */
const MAX_FACES = 2;

declare const self: DedicatedWorkerGlobalScope;

let landmarkerPromise: Promise<FaceLandmarker> | null = null;
/** Set once the landmarker has loaded (so `loading-model` is only reported the first time). */
let landmarkerReady = false;

/** An error with a code the page can turn into a friendly message. */
class StageError extends Error {
  constructor(
    readonly code: WorkerErrorCode,
    cause: unknown,
  ) {
    super(cause instanceof Error ? cause.message : String(cause));
  }
}

async function getLandmarker(): Promise<FaceLandmarker> {
  landmarkerPromise ??= (async () => {
    const fileset = await FilesetResolver.forVisionTasks(MODEL_PATHS.wasm, USE_MODULE_LOADER);
    return FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_PATHS.model, delegate: "CPU" },
      runningMode: "IMAGE",
      numFaces: MAX_FACES,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: true,
    });
  })();
  try {
    const landmarker = await landmarkerPromise;
    landmarkerReady = true;
    return landmarker;
  } catch (err) {
    landmarkerPromise = null; // allow a retry after a failed load
    throw new StageError("model", err);
  }
}

function post(message: WorkerResponse, transfer: Transferable[] = []): void {
  self.postMessage(message, transfer);
}

/** The mesh's unique lines, from MediaPipe's own tessellation (computed once per worker). */
let meshEdges: Uint16Array | null = null;

/**
 * The scan panel's drawing for one face (M7.5b): positions only, as fractions of the photo. The
 * region outlines are the clipped polygons the sampler will use.
 */
function scanGeometry(face: FaceResult, width: number, height: number): ScanGeometry {
  meshEdges ??= uniqueEdges(FaceLandmarker.FACE_LANDMARKS_TESSELATION);
  const px = face.landmarks.map((p) => ({ x: p.x * width, y: p.y * height }));
  return {
    width,
    height,
    points: packPoints(face.landmarks),
    edges: meshEdges.slice(), // a copy: the transferred buffer is gone from this side
    regions: packRegions(buildSampledRegions(px).regions, { width, height }),
  };
}

function toFaces(result: ReturnType<FaceLandmarker["detect"]>): FaceResult[] {
  return result.faceLandmarks.map((points, i) => {
    const m = result.facialTransformationMatrixes[i];
    return {
      landmarks: points.map(({ x, y, z }) => ({ x, y, z })),
      matrix: m ? { rows: m.rows, columns: m.columns, data: Array.from(m.data) } : null,
    };
  });
}

/**
 * Decode with EXIF orientation applied ("from-image", also the spec default; D-035) and draw at
 * most ANALYSIS_MAX_LONG_SIDE_PX on the long side. Returns the pixels; the bitmap is closed.
 */
async function preparePixels(photo: Blob): Promise<ImageData> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(photo, { imageOrientation: "from-image" });
  } catch (err) {
    throw new StageError("decode", err);
  }
  try {
    const size = fitLongSide(bitmap.width, bitmap.height, ANALYSIS_MAX_LONG_SIDE_PX);
    const canvas = new OffscreenCanvas(size.width, size.height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("2D canvas not available in the worker");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    return ctx.getImageData(0, 0, size.width, size.height);
  } finally {
    bitmap.close();
  }
}

async function analyse(id: number, photo: Blob): Promise<void> {
  const progress = (stage: AnalysisStage) => post({ type: "progress", id, stage });
  progress("preparing");
  let pixels: ImageData | null = await preparePixels(photo);
  // Load the model only now: MediaPipe fetches its loader with importScripts, which blocks this
  // thread, so loading in parallel would freeze the "preparing" stage on a slow connection.
  if (!landmarkerReady) progress("loading-model");
  const landmarker = await getLandmarker();
  progress("finding-face");
  const faces = toFaces(landmarker.detect(pixels));
  const { width, height } = pixels;
  if (faces.length === 1) {
    const geometry = scanGeometry(faces[0]!, width, height);
    post({ type: "scan", id, geometry }, geometryBuffers(geometry));
  }
  progress("checking");
  const { analysis, quality, sample } = analysePhotoParts(pixels, faces, { onStage: progress });
  const readings = sample ? buildScanReadings(pixels, sample, quality) : null;
  pixels = null; // the last reference to the photo's pixels in this worker
  post({ type: "analysis", id, analysis, width, height, readings });
}

/** Live camera hint (M7): quality checks on a small preview frame. Numbers only go back. */
async function preview(id: number, frame: ImageBitmap): Promise<void> {
  let pixels: ImageData | null;
  try {
    const canvas = new OffscreenCanvas(frame.width, frame.height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("2D canvas not available in the worker");
    ctx.drawImage(frame, 0, 0);
    pixels = ctx.getImageData(0, 0, frame.width, frame.height);
  } finally {
    frame.close(); // the frame is never kept (SPEC §5)
  }
  const landmarker = await getLandmarker();
  const faces = toFaces(landmarker.detect(pixels));
  const check = checkPreviewFrame(
    pixels,
    faces.map((f) => ({
      landmarksPx: f.landmarks.map((p) => ({ x: p.x * pixels!.width, y: p.y * pixels!.height })),
      matrix: f.matrix,
    })),
  );
  pixels = null;
  post({ type: "preview", id, check });
}

/**
 * White-paper calibration (M7): prepare the photo exactly as `analyse` does, measure the tapped
 * patch and analyse again with its gains. The pixels are dropped when this returns.
 */
async function calibrate(id: number, photo: Blob, point: CalibrationPoint): Promise<void> {
  let pixels: ImageData | null = await preparePixels(photo);
  const landmarker = await getLandmarker();
  const outcome = calibratePhoto(pixels, toFaces(landmarker.detect(pixels)), point);
  pixels = null;
  post({ type: "calibration", id, outcome });
}

function detect(id: number, image: ImageBitmap): void {
  // Dev-only path; loading errors are reported like any other.
  void (async () => {
    try {
      const initStart = performance.now();
      const alreadyLoaded = landmarkerReady;
      const landmarker = await getLandmarker();
      const initMs = alreadyLoaded ? 0 : performance.now() - initStart;
      const detectStart = performance.now();
      const result = landmarker.detect(image);
      const detectMs = performance.now() - detectStart;
      post({
        type: "result",
        id,
        faces: toFaces(result),
        imageWidth: image.width,
        imageHeight: image.height,
        detectMs,
        initMs,
      });
    } catch (err) {
      postError(id, err);
    } finally {
      image.close(); // free the transferred bitmap; the image itself is never kept (SPEC §5)
    }
  })();
}

function postError(id: number, err: unknown): void {
  const code = err instanceof StageError ? err.code : "unknown";
  post({ type: "error", id, code, message: err instanceof Error ? err.message : String(err) });
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === "detect") detect(msg.id, msg.image);
  else if (msg.type === "analyse")
    analyse(msg.id, msg.photo).catch((err) => postError(msg.id, err));
  else if (msg.type === "preview")
    preview(msg.id, msg.frame).catch((err) => postError(msg.id, err));
  else if (msg.type === "calibrate")
    calibrate(msg.id, msg.photo, msg.point).catch((err) => postError(msg.id, err));
};
