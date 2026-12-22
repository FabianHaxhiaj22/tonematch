/**
 * The photo analysis in one call (M6b, SPEC §5): detected faces + pixels → quality report and a
 * numbers-only photo summary. Pure. The worker (src/workers/landmarker.worker.ts) runs it next to
 * the landmarker, so the pixels never leave the worker and only this result reaches the page.
 */
import type { FlatMatrix } from "./matrix";
import type { RgbaImage } from "./image";
import { assessQuality, type QualityIssue, type QualityResult } from "./quality";
import { sampleSkin, type SkinSample } from "./sampler";
import { summarizePhoto, type PhotoSummary } from "./score";
import type { WhiteBalanceGains } from "./whiteBalance";

/** A detected face as MediaPipe returns it: landmarks normalised to [0, 1] of the image. */
export type DetectedFace = {
  landmarks: readonly { x: number; y: number }[];
  matrix: FlatMatrix | null;
};

/**
 * Why a photo can't be used. NO_FACE and MULTIPLE_FACES are the quality gate's blocking issues
 * (SPEC §6.1). NOT_ENOUGH_SKIN: one face, but no skin region kept enough pixels for a colour
 * (e.g. a tiny face or hair over the cheeks and forehead); without a colour there is nothing to
 * "analyse anyway", so it blocks too.
 */
export type BlockingReason = "NO_FACE" | "MULTIPLE_FACES" | "NOT_ENOUGH_SKIN";

export type PhotoAnalysis =
  | { kind: "blocked"; reason: BlockingReason }
  /** `warnings` empty = the photo passed every check. */
  | { kind: "analysed"; warnings: QualityIssue[]; summary: PhotoSummary };

/** The stages inside the analysis, reported for the scan panel (M7.5b). */
export type PipelineStage = "sampling" | "reading";

export type AnalyseOptions = {
  /**
   * White-balance gains from the calibration step (M7, SPEC §6.3), applied to the skin pixels
   * before conversion; the summary is then marked calibrated.
   */
  gains?: WhiteBalanceGains;
  /** Called as the analysis moves on to sampling the skin, then to reading the colour. */
  onStage?: (stage: PipelineStage) => void;
};

/** Warnings for regions the sampler found covered. */
function coverIssues(sample: SkinSample): QualityIssue[] {
  const covered = sample.coveredRegions;
  return [
    ...(covered.includes("forehead") ? (["FOREHEAD_COVERED"] as const) : []),
    ...(covered.some((n) => n !== "forehead") ? (["CHEEK_COVERED"] as const) : []),
  ].map((code) => ({ code, severity: "warning" as const }));
}

/**
 * The analysis with its working parts: the quality result and, when a single face was found,
 * the skin sample. The worker builds the scan panel's numbers from them (src/lib/scan); the
 * parts themselves stay in the worker.
 */
export type PhotoAnalysisParts = {
  analysis: PhotoAnalysis;
  quality: QualityResult;
  sample: SkinSample | null;
};

export function analysePhotoParts(
  img: RgbaImage,
  faces: readonly DetectedFace[],
  opts: AnalyseOptions = {},
): PhotoAnalysisParts {
  const facesPx = faces.map((f) => ({
    landmarksPx: f.landmarks.map((p) => ({ x: p.x * img.width, y: p.y * img.height })),
    matrix: f.matrix,
  }));
  const quality = assessQuality(img, facesPx);
  const blocking = quality.issues.find((i) => i.severity === "blocking");
  if (blocking) {
    const reason = blocking.code === "NO_FACE" ? "NO_FACE" : "MULTIPLE_FACES";
    return { analysis: { kind: "blocked", reason }, quality, sample: null };
  }
  opts.onStage?.("sampling");
  const sample = sampleSkin(img, facesPx[0]!.landmarksPx, { gains: opts.gains });
  opts.onStage?.("reading");
  const issues = [...quality.issues, ...coverIssues(sample)];
  const summary = summarizePhoto(sample, { ...quality, issues });
  if (!summary)
    return { analysis: { kind: "blocked", reason: "NOT_ENOUGH_SKIN" }, quality, sample };
  return {
    analysis: {
      kind: "analysed",
      warnings: issues.filter((i) => i.severity === "warning"),
      summary,
    },
    quality: { ...quality, issues },
    sample,
  };
}

/** The analysis alone (see analysePhotoParts). */
export function analysePhoto(
  img: RgbaImage,
  faces: readonly DetectedFace[],
  opts: AnalyseOptions = {},
): PhotoAnalysis {
  return analysePhotoParts(img, faces, opts).analysis;
}
