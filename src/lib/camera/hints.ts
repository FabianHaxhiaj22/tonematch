/**
 * Live hints for the camera view (M7, D-042): one short hint from a quick check of a small
 * preview frame, steadied so it doesn't flicker, and paced so slow phones check less often.
 * Pure; the worker measures, this decides what to say.
 */
import type { QualityCode } from "@/lib/analysis/quality";
import {
  FACE_MAX_CENTRE_OFFSET_FRACTION,
  FACE_MAX_WIDTH_FRACTION,
  FACE_MAX_CHEEK_LIGHTNESS_DIFF,
  HINT_STABLE_CHECKS,
  PREVIEW_CHECK_DUTY_FACTOR,
  PREVIEW_CHECK_MAX_INTERVAL_MS,
  PREVIEW_CHECK_MIN_INTERVAL_MS,
} from "./config";

/** A box in fractions of the frame (0–1). */
export type NormalizedBox = { x: number; y: number; width: number; height: number };

/** What the worker reports for one preview frame: numbers and codes only. */
export type PreviewCheck = {
  /** Faces found (0, 1 or 2: the detector stops at 2). */
  faces: number;
  /** Quality-gate codes for the frame (SPEC §6.1); BLURRY is ignored for a live preview. */
  issues: readonly QualityCode[];
  /** The single face, when there is exactly one. */
  face: {
    box: NormalizedBox;
    /** |ΔL*| between the cheeks' median lightness; null when the cheeks are too small to judge. */
    cheekLightnessDiff: number | null;
  } | null;
};

export const CAMERA_HINTS = [
  "noFace",
  "oneFace",
  "closer",
  "back",
  "centre",
  "dark",
  "bright",
  "window",
  "straight",
  "ready",
] as const;
export type CameraHint = (typeof CAMERA_HINTS)[number];

/**
 * The one hint to show, most important first: find the face, frame it, then the light, then the
 * head angle. "ready" when nothing needs changing.
 */
export function hintFor(check: PreviewCheck): CameraHint {
  if (check.faces === 0) return "noFace";
  if (check.faces > 1) return "oneFace";
  const has = (code: QualityCode) => check.issues.includes(code);
  const face = check.face;
  if (has("FACE_TOO_SMALL")) return "closer";
  if (face && face.box.width > FACE_MAX_WIDTH_FRACTION) return "back";
  if (face && offCentre(face.box)) return "centre";
  if (has("TOO_DARK")) return "dark";
  if (has("TOO_BRIGHT")) return "bright";
  const uneven =
    face?.cheekLightnessDiff != null && face.cheekLightnessDiff > FACE_MAX_CHEEK_LIGHTNESS_DIFF;
  if (uneven || has("COLOR_CAST")) return "window";
  if (has("HEAD_TILTED")) return "straight";
  return "ready";
}

function offCentre(box: NormalizedBox): boolean {
  const dx = box.x + box.width / 2 - 0.5;
  const dy = box.y + box.height / 2 - 0.5;
  return (
    Math.abs(dx) > FACE_MAX_CENTRE_OFFSET_FRACTION || Math.abs(dy) > FACE_MAX_CENTRE_OFFSET_FRACTION
  );
}

/** The hint on screen, and a different one waiting to be confirmed by the next checks. */
export type HintState = { shown: CameraHint | null; candidate: CameraHint | null; count: number };

export const INITIAL_HINT_STATE: HintState = { shown: null, candidate: null, count: 0 };

/**
 * Steady the hint: the first one shows at once; after that a different hint replaces the shown
 * one only when `stableChecks` checks in a row agree on it.
 */
export function nextHintState(
  state: HintState,
  hint: CameraHint,
  stableChecks: number = HINT_STABLE_CHECKS,
): HintState {
  if (state.shown === null || hint === state.shown)
    return { shown: hint, candidate: null, count: 0 };
  const count = hint === state.candidate ? state.count + 1 : 1;
  if (count >= stableChecks) return { shown: hint, candidate: null, count: 0 };
  return { shown: state.shown, candidate: hint, count };
}

/**
 * Wait before the next preview check, from how long the last one took: a few times its duration,
 * within [PREVIEW_CHECK_MIN_INTERVAL_MS, PREVIEW_CHECK_MAX_INTERVAL_MS].
 */
export function nextCheckDelay(lastCheckMs: number): number {
  const wanted = Number.isFinite(lastCheckMs) ? lastCheckMs * PREVIEW_CHECK_DUTY_FACTOR : Infinity;
  return Math.min(PREVIEW_CHECK_MAX_INTERVAL_MS, Math.max(PREVIEW_CHECK_MIN_INTERVAL_MS, wanted));
}
