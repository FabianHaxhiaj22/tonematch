/**
 * Server side of the landing demos (M7.5): the real engine's metal ranking for each undertone
 * bucket. Depth never changes metal tiers (SPEC §7, tested in the engine), and the demos use full
 * confidence and no notes, so five rankings cover every colour the demos can show.
 */
import type { UndertoneLabel } from "@/lib/analysis/undertone";
import { recommend, type RecommendData } from "@/lib/recommend";
import type { Rankings } from "./tone";

const BUCKETS: readonly UndertoneLabel[] = [
  "cool",
  "neutral-cool",
  "neutral",
  "neutral-warm",
  "warm",
];

/** Any depth will do (it never affects metals); this one is a valid depth / MST pair. */
const ANY_DEPTH = { depth: "medium", mstApprox: 5 } as const;

export function rankingsByUndertone(data: RecommendData): Rankings {
  const rank = (undertone: UndertoneLabel) =>
    recommend({ undertone, ...ANY_DEPTH, confidence: 1, notes: [] }, data).metals;
  const out: Partial<Record<UndertoneLabel, Rankings[UndertoneLabel]>> = {};
  for (const undertone of BUCKETS) out[undertone] = rank(undertone);
  return out as Rankings;
}
