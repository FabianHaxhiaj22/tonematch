/**
 * Landing demos (M7.5, D-043): an illustrative colour → what the app's own rules make of it.
 * Pure and client-safe: it never imports the recommendation engine at runtime (that would pull
 * the data schemas and Zod into the landing bundle). The engine's ranking for each undertone
 * bucket is computed on the server by rankings.ts and passed in.
 */
import type { DepthLabel } from "@/lib/analysis/config";
import { depthFromLab } from "@/lib/analysis/depth";
import { photoUndertoneScore, undertoneLabel, type UndertoneLabel } from "@/lib/analysis/undertone";
import { labToSrgb, rgbToHex, type Lab } from "@/lib/color";
import type { MetalRecommendation } from "@/lib/recommend";
import {
  CAPTION_MAX_METALS,
  DEMO_CALIBRATED,
  DEPTH_SLIDER,
  SKIN_CHROMA_BASE,
  SKIN_CHROMA_OFFSET,
  SKIN_CHROMA_SPREAD,
  SKIN_CHROMA_SWING,
  SKIN_HUE_CENTRE_DEG,
  SKIN_HUE_SWING_DEG,
  SKIN_L_LIGHTEST,
  SKIN_L_RANGE,
  UNDERTONE_SLIDER,
} from "./config";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const DEG_TO_RAD = Math.PI / 180;

/** Illustrative skin colour: depth 0 (light) … 1 (deep), undertone −1 (cool) … +1 (warm). */
export function toneLab(depth: number, undertone: number): Lab {
  const d = clamp(depth, 0, 1);
  const u = clamp(undertone, -1, 1);
  const C =
    SKIN_CHROMA_BASE +
    SKIN_CHROMA_SWING * Math.sin(Math.PI * (d * SKIN_CHROMA_SPREAD + SKIN_CHROMA_OFFSET));
  const h = (SKIN_HUE_CENTRE_DEG + u * SKIN_HUE_SWING_DEG) * DEG_TO_RAD;
  return { L: SKIN_L_LIGHTEST - d * SKIN_L_RANGE, a: C * Math.cos(h), b: C * Math.sin(h) };
}

/** The light table's slider values (DEPTH_SLIDER, UNDERTONE_SLIDER ranges) → Lab. */
export function toneFromSliders(depthValue: number, undertoneValue: number): Lab {
  const d = (depthValue - DEPTH_SLIDER.min) / (DEPTH_SLIDER.max - DEPTH_SLIDER.min);
  const u = undertoneValue / Math.max(Math.abs(UNDERTONE_SLIDER.min), UNDERTONE_SLIDER.max);
  return toneLab(d, u);
}

/** Display colour of a Lab value (clamped into sRGB). */
export function toneHex(lab: Lab): string {
  return rgbToHex(labToSrgb(lab));
}

/** The engine's metal ranking for each undertone bucket (from rankings.ts). */
export type Rankings = Readonly<Record<UndertoneLabel, readonly MetalRecommendation[]>>;

export type ToneReading = {
  depth: DepthLabel;
  /** Approximate MST index 1–10 (always labelled approximate). */
  mstApprox: number;
  undertone: UndertoneLabel;
  /** Photo undertone score, −1 cool … +1 warm (the demo uses the calibrated cap). */
  score: number;
  /** Every metal, ranked by the real engine (best first). */
  metals: readonly MetalRecommendation[];
};

/** What the app's rules make of an illustrative colour: depth, undertone and ranked metals. */
export function readTone(lab: Lab, rankings: Rankings): ToneReading {
  const depth = depthFromLab(lab);
  const score = photoUndertoneScore(lab, { calibrated: DEMO_CALIBRATED });
  const undertone = undertoneLabel(score);
  return {
    depth: depth.label,
    mstApprox: depth.mstApprox,
    undertone,
    score,
    metals: rankings[undertone],
  };
}

/**
 * The plain tone sentence (M7.5): "Warm undertone · Medium depth → yellow gold & rose gold suit
 * you best". A message key plus its parameters; the caller turns metal ids into names.
 * - neutral: every family works, so the sentence says so instead of listing five metals;
 * - otherwise the "best" metals in engine order, at most CAPTION_MAX_METALS.
 */
export type ToneCaption =
  | { key: "tone.sentence.balanced"; undertone: UndertoneLabel; depth: DepthLabel }
  | {
      key: "tone.sentence.one" | "tone.sentence.many";
      undertone: UndertoneLabel;
      depth: DepthLabel;
      metals: string[];
    };

export function toneCaption(
  reading: Pick<ToneReading, "undertone" | "depth" | "metals">,
): ToneCaption {
  const { undertone, depth } = reading;
  if (undertone === "neutral") return { key: "tone.sentence.balanced", undertone, depth };
  const metals = reading.metals
    .filter((m) => m.tier === "best")
    .slice(0, CAPTION_MAX_METALS)
    .map((m) => m.id);
  return {
    key: metals.length === 1 ? "tone.sentence.one" : "tone.sentence.many",
    undertone,
    depth,
    metals,
  };
}

/** "a", "a & b", "a, b & c": the last pair joined with `and` (" & " in en, " dhe " in sq). */
export function joinNames(names: readonly string[], and: string): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")}${and}${names[names.length - 1]}`;
}
