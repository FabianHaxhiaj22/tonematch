/**
 * Between a live result and a saved one. A saved entry keeps the engine input (undertone, depth,
 * MST, confidence, notes), the skin colour and the answers; opening it runs the engine again
 * (`buildViewFromInput`), so a saved result shows exactly what the live one showed with the
 * current data.
 */
import type { QuizAnswers } from "@/lib/analysis/undertone";
import { QUIZ_QUESTIONS } from "@/lib/analysis/undertone";
import type { Lab } from "@/lib/color";
import type { RecommendInput } from "@/lib/recommend/engine";
import type { RecommendData } from "@/lib/recommend/schema";
import { buildViewFromInput, type ResultsView } from "@/lib/results/viewModel";
import type { SavedContent, SavedResult } from "./schema";

/** What would be stored for a live result: only the listed numbers and codes, copied field by field. */
export function toSavedContent(
  input: RecommendInput,
  skin: Lab,
  answers: QuizAnswers,
): SavedContent {
  const kept: SavedContent["answers"] = {};
  for (const q of QUIZ_QUESTIONS) {
    const a = answers[q];
    if (a !== undefined) kept[q] = a;
  }
  return {
    undertone: input.undertone,
    depth: input.depth,
    mstApprox: input.mstApprox,
    confidence: input.confidence,
    skin: { L: skin.L, a: skin.a, b: skin.b },
    answers: kept,
    notes: [...input.notes],
  };
}

/** The engine input stored in a saved entry. */
export function savedInput(entry: SavedContent): RecommendInput {
  return {
    undertone: entry.undertone,
    depth: entry.depth,
    mstApprox: entry.mstApprox,
    confidence: entry.confidence,
    notes: entry.notes,
  };
}

/** The results view for a saved entry, rebuilt from its numbers. */
export function buildSavedView(entry: SavedResult, data: RecommendData): ResultsView {
  return buildViewFromInput(savedInput(entry), entry.skin, data);
}
