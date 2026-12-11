/**
 * The photo-only reading the scan panel shows (M7.5b): the undertone score before the quiz,
 * the approximate MST position and the photo confidence with its factors. The same functions the
 * results page uses (M4), so the panel can never disagree with it. Pure.
 */
import { DEPTH_SCALE } from "@/lib/analysis/config";
import { photoConfidence } from "@/lib/analysis/confidence";
import { depthFromLab } from "@/lib/analysis/depth";
import type { PhotoSummary } from "@/lib/analysis/score";
import { photoUndertoneScore, undertoneLabel, type UndertoneLabel } from "@/lib/analysis/undertone";
import { factorKey, factorPercent } from "./factors";

export type PhotoReading = {
  /** Photo undertone score p, −1 (cool) … +1 (warm); capped without white paper (SPEC §6.6). */
  score: number;
  label: UndertoneLabel;
  /** Approximate Monk Skin Tone index 1–10, and how many steps the scale has. */
  mstApprox: number;
  mstSteps: number;
  /** Photo confidence 0–100, rounded. */
  confidencePercent: number;
  /** What lowered it: message key and the change in percent (e.g. −15). */
  factors: { reason: string; key: string; percent: number }[];
};

export function photoReading(summary: PhotoSummary): PhotoReading {
  const { skin, evidence } = summary;
  const score = photoUndertoneScore(skin, { calibrated: evidence.calibrated });
  const confidence = photoConfidence(evidence);
  return {
    score,
    label: undertoneLabel(score),
    mstApprox: depthFromLab(skin).mstApprox,
    mstSteps: DEPTH_SCALE.length,
    confidencePercent: Math.round(confidence.value * 100),
    factors: confidence.factors.map((f) => ({
      reason: f.reason,
      key: factorKey(f.reason),
      percent: factorPercent(f.factor),
    })),
  };
}
