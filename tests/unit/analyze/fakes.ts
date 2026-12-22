/** A controllable stand-in for the landmarker worker client, and canned analysis results. */
import type { CalibrationOutcome, CalibrationPoint } from "@/lib/analysis/calibration";
import type { PhotoAnalysis } from "@/lib/analysis/pipeline";
import type { PhotoSummary } from "@/lib/analysis/score";
import type { PreviewCheck } from "@/lib/camera";
import type { AnalysisResult } from "@/features/analyze/landmarkerClient";
import type { Analyser } from "@/features/analyze/runAnalysis";
import type { ScanGeometry } from "@/lib/scan/geometry";
import type { ScanReadings } from "@/lib/scan/readings";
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

/** A tiny scan drawing (M7.5b): three points, one triangle, one region. Numbers only. */
export function geometry(): ScanGeometry {
  return {
    width: 1280,
    height: 1600,
    points: Float32Array.from([0.4, 0.3, 0.6, 0.3, 0.5, 0.6]),
    edges: Uint16Array.from([0, 1, 1, 2, 0, 2]),
    regions: {
      forehead: Float32Array.from([0.45, 0.32, 0.55, 0.32, 0.5, 0.36]),
      rightCheek: new Float32Array(0),
      leftCheek: new Float32Array(0),
    },
  };
}

const lab = (L: number, a: number, b: number) => ({ L, a, b });

/** Readings for the scan panel (M7.5b). */
export const READINGS: ScanReadings = {
  regions: {
    forehead: {
      median: lab(63, 12, 19),
      kept: 2100,
      covered: false,
      samples: [lab(62, 12, 18), lab(64, 13, 20)],
    },
    rightCheek: { median: lab(61, 14, 19), kept: 1500, covered: false, samples: [lab(61, 14, 19)] },
    leftCheek: { median: lab(62, 13, 18), kept: 1400, covered: false, samples: [lab(62, 13, 18)] },
  },
  angles: { yaw: 4.2, pitch: -3.1 },
  castChroma: 2.4,
};

export type Call = {
  photo: Blob;
  progress: (stage: AnalysisStage) => void;
  /** The worker's `scan` message (M7.5b). */
  scan: (geometry: ScanGeometry) => void;
  resolve: (
    analysis: PhotoAnalysis,
    size?: { width: number; height: number },
    readings?: ScanReadings | null,
  ) => void;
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
    analyse: (photo, progress, onScan) =>
      new Promise<AnalysisResult>((res, reject) => {
        calls.push({
          photo,
          progress,
          scan: (g) => onScan?.(g),
          resolve: (analysis, size = { width: 1280, height: 1600 }, readings = null) =>
            res({ analysis, ...size, readings }),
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
