/**
 * Photo-confidence factors (src/lib/analysis/confidence.ts) as the scan panel lists them
 * (M7.5b): a short label per reason (the quality warnings get shorter names than the report's
 * titles, which sit on the same screen). None mentions makeup (SPEC §13). Pure.
 */
import { PHOTO_ISSUE_FACTORS } from "@/lib/analysis/config";

/** Reasons photoConfidence can give besides the quality warnings. */
export const OTHER_FACTOR_REASONS = [
  "uncalibrated",
  "fewPixels",
  "lowPixelRegion",
  "cheekImbalance",
  "cheekDisagreement",
  "unevenLighting",
  "cheekRedness",
] as const;

/** Message key for a confidence factor's reason; an unknown reason gets a generic label. */
export function factorKey(reason: string): string {
  if (
    reason in PHOTO_ISSUE_FACTORS ||
    (OTHER_FACTOR_REASONS as readonly string[]).includes(reason)
  ) {
    return `analyze.scan.factors.${reason}`;
  }
  return "analyze.scan.factors.other";
}

/** A factor as a signed percentage change, e.g. 0.85 → −15. */
export function factorPercent(factor: number): number {
  return Math.round((factor - 1) * 100);
}
