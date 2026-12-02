/**
 * The undertone dial on the results page (M7.5, D-043): a half circle from cool (left) through
 * neutral (top) to warm (right), with a needle at the fused undertone score. Pure.
 */
import { UNDERTONE_CUTS } from "@/lib/analysis/config";
import type { UndertoneLabel } from "@/lib/analysis/undertone";

/** The dial's sweep: −90° (cool end, pointing left) … +90° (warm end, pointing right). */
export const DIAL_SWEEP_DEG = 90;

/** Needle angle in degrees for a fused score −1 (cool) … +1 (warm); 0 points straight up. */
export function dialAngle(score: number): number {
  return Math.max(-1, Math.min(1, score)) * DIAL_SWEEP_DEG;
}

/**
 * The middle of each undertone bucket on the −1…+1 scale, from the classification cut-points
 * (UNDERTONE_CUTS). A saved result keeps only its label, not the fused score (the saved schema
 * holds numbers the user agreed to keep; D-040), so its dial points at its bucket's middle.
 */
export const BUCKET_CENTRE: Readonly<Record<UndertoneLabel, number>> = {
  cool: (-1 + UNDERTONE_CUTS.coolBelow) / 2,
  "neutral-cool": (UNDERTONE_CUTS.coolBelow + UNDERTONE_CUTS.neutralCoolBelow) / 2,
  neutral: (UNDERTONE_CUTS.neutralCoolBelow + UNDERTONE_CUTS.neutralWarmAbove) / 2,
  "neutral-warm": (UNDERTONE_CUTS.neutralWarmAbove + UNDERTONE_CUTS.warmAbove) / 2,
  warm: (UNDERTONE_CUTS.warmAbove + 1) / 2,
};

/** A point on the dial's arc for a score, in a box where the centre is (cx, cy). */
export function dialPoint(score: number, cx: number, cy: number, r: number) {
  const a = (dialAngle(score) * Math.PI) / 180;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}
