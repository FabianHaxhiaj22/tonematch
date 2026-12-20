/**
 * White-paper calibration step (M7, SPEC §6.3, D-042): where the user tapped, and the colours
 * shown before and after the correction. Pure. The patch itself is measured in the worker
 * (measureWhitePatch in ./whiteBalance), so the page only ever sees these numbers.
 */
import { labToSrgb, linearToSrgb, rgbToHex, type Lab, type LinearRgb } from "@/lib/color";
import { CALIBRATION_MARKER_STEP } from "./config";
import { pointInPolygon } from "./geometry";
import type { RgbaImage } from "./image";
import { looksLikeBackground, similarRegion } from "./paperRegion";
import { analysePhoto, type DetectedFace } from "./pipeline";
import { faceOutline } from "./regions";
import type { PhotoSummary } from "./score";
import { applyGains, measureWhitePatch, type WhiteBalanceGains } from "./whiteBalance";

/** A point in fractions of the photo (0–1 from the top-left corner), as tapped on the page. */
export type CalibrationPoint = { x: number; y: number };

const clamp01 = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0.5));

/** The tapped point in image pixels (pixel centres, inside the image). */
export function pointToPixel(
  p: CalibrationPoint,
  width: number,
  height: number,
): { x: number; y: number } {
  return {
    x: Math.min(width - 1, Math.floor(clamp01(p.x) * width)),
    y: Math.min(height - 1, Math.floor(clamp01(p.y) * height)),
  };
}

/** Keyboard alternative to tapping: the arrow keys move the marker by CALIBRATION_MARKER_STEP. */
export function moveMarker(p: CalibrationPoint, key: string): CalibrationPoint | null {
  const s = CALIBRATION_MARKER_STEP;
  const moves: Record<string, [number, number]> = {
    ArrowLeft: [-s, 0],
    ArrowRight: [s, 0],
    ArrowUp: [0, -s],
    ArrowDown: [0, s],
  };
  const m = moves[key];
  return m ? { x: clamp01(p.x + m[0]), y: clamp01(p.y + m[1]) } : null;
}

/** The before/after colours of the calibration preview, as sRGB hex for display. */
export type CalibrationSwatches = {
  paperBefore: string;
  paperAfter: string;
  skinBefore: string;
  skinAfter: string;
};

export function calibrationSwatches(
  patchMean: LinearRgb,
  gains: WhiteBalanceGains,
  skinBefore: Lab,
  skinAfter: Lab,
): CalibrationSwatches {
  return {
    paperBefore: rgbToHex(linearToSrgb(patchMean)),
    paperAfter: rgbToHex(linearToSrgb(applyGains(patchMean, gains))),
    skinBefore: rgbToHex(labToSrgb(skinBefore)),
    skinAfter: rgbToHex(labToSrgb(skinAfter)),
  };
}

/**
 * Why a tap can't calibrate: the white-balance patch checks (./whiteBalance); a tap on the face
 * itself (skin often passes those checks, so it is refused by position); a tap on the background
 * around the head (an off-white wall passes them too, so it is refused by shape, D-046); or a
 * photo that no longer analyses (not expected: it is the photo that was just analysed).
 */
export type CalibrationFailure =
  | "OUTSIDE_IMAGE"
  | "TOO_DARK"
  | "CLIPPED"
  | "GAINS_OUT_OF_RANGE"
  | "ON_FACE"
  | "BACKGROUND"
  | "NOT_ANALYSED";

export type CalibrationOutcome =
  | { ok: true; patchMean: LinearRgb; gains: WhiteBalanceGains; summary: PhotoSummary }
  | { ok: false; reason: CalibrationFailure };

/**
 * Measure the white patch at `point` and analyse the photo again with its gains (SPEC §6.3). The
 * worker runs this on the same decoded, downscaled pixels as the first analysis. Numbers only.
 */
export function calibratePhoto(
  img: RgbaImage,
  faces: readonly DetectedFace[],
  point: CalibrationPoint,
): CalibrationOutcome {
  const px = pointToPixel(point, img.width, img.height);
  const face = faces[0];
  if (face) {
    const landmarksPx = face.landmarks.map((p) => ({ x: p.x * img.width, y: p.y * img.height }));
    if (pointInPolygon(px, faceOutline(landmarksPx).hull)) return { ok: false, reason: "ON_FACE" };
  }
  const patch = measureWhitePatch(img, px.x, px.y);
  if (!patch.ok) return { ok: false, reason: patch.reason };
  // "Around the head" needs a head: without a face the analysis below refuses the photo anyway.
  if (face && looksLikeBackground(similarRegion(img, px.x, px.y))) {
    return { ok: false, reason: "BACKGROUND" };
  }
  const analysis = analysePhoto(img, faces, { gains: patch.gains });
  if (analysis.kind !== "analysed") return { ok: false, reason: "NOT_ANALYSED" };
  return { ok: true, patchMean: patch.patchMean, gains: patch.gains, summary: analysis.summary };
}
