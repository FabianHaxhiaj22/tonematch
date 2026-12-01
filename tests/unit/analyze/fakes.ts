/** A controllable stand-in for the landmarker worker client, and canned analysis results. */
import type { CalibrationOutcome, CalibrationPoint } from "@/lib/analysis/calibration";
import type { PhotoAnalysis } from "@/lib/analysis/pipeline";
import type { PhotoSummary } from "@/lib/analysis/score";
import type { PreviewCheck } from "@/lib/camera";
import type { AnalysisResult } from "@/features/analyze/landmarkerClient";
import type { Analyser } from "@/features/analyze/runAnalysis";
import type { AnalysisStage } from "@/workers/landmarker.protocol";

export const SUMMARY: PhotoSummary = {
  skin: { L: 62, a: 13, b: 19 },
  evidence: {
    overriddenIssues: [],
    usedPixels: 5000,
    lowPixelRegionCount: 0,
    cheekImbalance: false,
    cheekChromatic: 1,
    unevenLighting: false,
    cheekRedness: false,
    calibrated: false,
  },
};

/** The same photo after white-paper calibration (M7): a slightly cooler skin colour. */
export const CALIBRATED_SUMMARY: PhotoSummary = {
  skin: { L: 62, a: 12, b: 14 },
  evidence: { ...SUMMARY.evidence, calibrated: true },
};

export const CALIBRATED: CalibrationOutcome = {
  ok: true,
  patchMean: { r: 0.83, g: 0.73, b: 0.55 },
  gains: { r: 0.89, g: 1.01, b: 1.35 },
  summary: CALIBRATED_SUMMARY,
};

export const WARNINGS = [
  { code: "FACE_TOO_SMALL", severity: "warning", value: 0.2, limit: 0.25 },
  { code: "TOO_DARK", severity: "warning", value: 70, limit: 90 },
] as const;

export const PASSED: PhotoAnalysis = { kind: "analysed", warnings: [], summary: SUMMARY };
export const SMALL_AND_DARK: PhotoAnalysis = {
  kind: "analysed",
  warnings: WARNINGS.map((w) => ({ ...w })),
  summary: SUMMARY,
};
export const NO_FACE: PhotoAnalysis = { kind: "blocked", reason: "NO_FACE" };

export type Call = {
  photo: Blob;
  progress: (stage: AnalysisStage) => void;
  resolve: (analysis: PhotoAnalysis, size?: { width: number; height: number }) => void;
  reject: (err: Error) => void;
};

export type PreviewCall = {
  frame: ImageBitmap;
  resolve: (check: PreviewCheck) => void;
  reject: (err: Error) => void;
};

export type CalibrateCall = {
  photo: Blob;
  point: CalibrationPoint;
  resolve: (outcome: CalibrationOutcome) => void;
  reject: (err: Error) => void;
};

export function fakeAnalyser(): {
  analyser: Analyser;
  calls: Call[];
  previews: PreviewCall[];
  calibrations: CalibrateCall[];
} {
  const calls: Call[] = [];
  const previews: PreviewCall[] = [];
  const calibrations: CalibrateCall[] = [];
  const analyser: Analyser = {
    analyse: (photo, progress) =>
      new Promise<AnalysisResult>((res, reject) => {
        calls.push({
          photo,
          progress,
          resolve: (analysis, size = { width: 1280, height: 1600 }) => res({ analysis, ...size }),
          reject,
        });
      }),
    preview: (frame) =>
      new Promise<PreviewCheck>((resolve, reject) => previews.push({ frame, resolve, reject })),
    calibrate: (photo, point) =>
      new Promise<CalibrationOutcome>((resolve, reject) =>
        calibrations.push({ photo, point, resolve, reject }),
      ),
  };
  return { analyser, calls, previews, calibrations };
}
