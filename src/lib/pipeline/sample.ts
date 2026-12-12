/**
 * Server side of the pipeline (M7.5e, D-044): the illustration's reading, worked out by the app's
 * own rules from the landing face card's illustrative skin colour (never a real person's). Runs on
 * the server only (it needs the recommendation data), so the data schemas never ship.
 */
import { SCAN_SKIN } from "@/lib/landing/config";
import { rankingsByUndertone } from "@/lib/landing/rankings";
import { readTone, toneHex, toneLab } from "@/lib/landing/tone";
import type { RecommendData } from "@/lib/recommend";
import type { DepthLabel } from "@/lib/analysis/config";
import type { UndertoneLabel } from "@/lib/analysis/undertone";
import type { Lab } from "@/lib/color";
import { PIPELINE_PICKS } from "./config";

export type PipelineSample = {
  /** The illustration's skin colour, rounded to one decimal as shown. */
  lab: Lab;
  hex: string;
  undertone: UndertoneLabel;
  depth: DepthLabel;
  /** Approximate MST index (always labelled approximate). */
  mstApprox: number;
  /** The engine's top metals for that reading, best first, with their data colours. */
  metals: { id: string; swatch: readonly string[] }[];
};

const ONE_DECIMAL = 10;
const round1 = (v: number) => Math.round(v * ONE_DECIMAL) / ONE_DECIMAL;

export function pipelineSample(data: RecommendData): PipelineSample {
  const lab = toneLab(SCAN_SKIN.depth, SCAN_SKIN.undertone);
  const reading = readTone(lab, rankingsByUndertone(data));
  const swatchOf = new Map(data.metals.map((m) => [m.id, m.swatch]));
  return {
    lab: { L: round1(lab.L), a: round1(lab.a), b: round1(lab.b) },
    hex: toneHex(lab),
    undertone: reading.undertone,
    depth: reading.depth,
    mstApprox: reading.mstApprox,
    metals: reading.metals
      .slice(0, PIPELINE_PICKS)
      .map((m) => ({ id: m.id, swatch: swatchOf.get(m.id)! })),
  };
}
