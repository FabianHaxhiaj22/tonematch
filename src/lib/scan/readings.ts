/**
 * The numbers the scan panel shows next to the photo (M7.5b, D-043), built in the worker from the
 * skin sample and the quality result: per region the median colour, how many pixels were kept
 * and a few evenly spaced sampled colours (for the a*b* plot); the head angles; the background
 * cast strength. Numbers only: no pixel positions, nothing that could rebuild the photo. Pure.
 */
import type { RegionName } from "@/lib/analysis/config";
import type { RgbaImage } from "@/lib/analysis/image";
import type { QualityResult } from "@/lib/analysis/quality";
import { REGION_NAMES } from "@/lib/analysis/regions";
import { pixelLab, type SkinSample } from "@/lib/analysis/sampler";
import type { WhiteBalanceGains } from "@/lib/analysis/whiteBalance";
import type { Lab } from "@/lib/color";
import { SAMPLES_PER_REGION } from "./config";

export type RegionReading = {
  /** Median colour of the kept pixels; null when none were kept. */
  median: Lab | null;
  /** Pixels left after the filters (SPEC §6.2). */
  kept: number;
  /** Something is in front of the region, so it isn't part of the reading. */
  covered: boolean;
  /** Up to SAMPLES_PER_REGION colours of kept pixels, evenly spaced. */
  samples: Lab[];
};

export type ScanReadings = {
  regions: Record<RegionName, RegionReading>;
  /** Head turn (yaw) and tilt (pitch) in degrees; null without a transformation matrix. */
  angles: { yaw: number; pitch: number } | null;
  /** Strength (chroma) of the background colour cast; null when it couldn't be judged. */
  castChroma: number | null;
};

/**
 * `max` items spread evenly over `items` (first one included), or all of them when there are
 * fewer. Works on any array-like, e.g. the sampler's Uint32Array of kept pixels.
 */
export function pickSamplePixels(items: ArrayLike<number>, max = SAMPLES_PER_REGION): number[] {
  const n = items.length;
  if (max <= 0 || n === 0) return [];
  if (n <= max) return Array.from(items);
  const out: number[] = [];
  for (let i = 0; i < max; i++) out.push(items[Math.floor((i * n) / max)]!);
  return out;
}

export function buildScanReadings(
  img: RgbaImage,
  sample: SkinSample,
  quality: QualityResult,
  gains?: WhiteBalanceGains,
): ScanReadings {
  const regions = {} as Record<RegionName, RegionReading>;
  for (const name of REGION_NAMES) {
    const r = sample.regions[name];
    regions[name] = {
      median: r.median ? { ...r.median } : null,
      kept: r.validPixels,
      covered: sample.coveredRegions.includes(name),
      samples: pickSamplePixels(r.validIndices).map((i) => pixelLab(img, i, gains)),
    };
  }
  const angles = quality.metrics?.angles;
  return {
    regions,
    angles: angles ? { yaw: angles.yaw, pitch: angles.pitch } : null,
    castChroma: quality.metrics?.backgroundCastChroma ?? null,
  };
}
