/**
 * "Reading now" on the refine screen (M7.5 PR 3, D-043): the result so far, updated with every
 * answer. It is the same fused reading the results page will show: M4's `scorePhoto` over the
 * kept photo summary and the answers given so far, and "uncertain" exactly where the engine
 * switches to "Both can work" (below LOW_CONFIDENCE_THRESHOLD). Deliberately imports nothing from
 * the results view model or the engine's data, so the quiz page doesn't load Zod or the data
 * files (D-039); a unit test checks it agrees with the results page.
 */
import { scorePhoto, type PhotoSummary } from "@/lib/analysis/score";
import type { QuizAnswers, UndertoneLabel } from "@/lib/analysis/undertone";
import { LOW_CONFIDENCE_THRESHOLD } from "@/lib/recommend/config";

export type ReadingNow = {
  /** M4's undertone label for the fused score. */
  label: UndertoneLabel;
  /** True where the results page leads with "Both can work". */
  uncertain: boolean;
  /** Overall confidence as a whole percentage, 0–100 (as the results page rounds it). */
  percent: number;
};

export function readingNow(summary: PhotoSummary, answers: QuizAnswers): ReadingNow {
  const score = scorePhoto(summary, answers);
  return {
    label: score.undertone.label,
    uncertain: score.confidence < LOW_CONFIDENCE_THRESHOLD,
    percent: Math.round(Math.min(1, Math.max(0, score.confidence)) * 100),
  };
}
