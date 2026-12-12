"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { CONTAINER_NARROW } from "@/components/layout/container";
import { FlowSteps } from "@/components/layout/FlowSteps";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { BUTTON_TEXT } from "@/components/ui/buttons";
import { RememberResult } from "@/features/saved/RememberResult";
import { useT } from "@/i18n/useT";
import { buildViewFromInput, liveInput } from "@/lib/results";
import { toSavedContent } from "@/lib/saved";
import { selectSummary, useAnalysisStore } from "@/store/analysis";
import { useFlowStore } from "@/store/flow";
import { useQuizStore } from "@/store/quiz";
import { RECOMMEND_DATA } from "./config";
import { GuessCompare } from "./GuessCompare";
import { ResultsView } from "./ResultsView";
import { StartWithPhoto } from "./StartWithPhoto";

/**
 * /results (M6b-2). Built in the browser from what this tab holds: the numbers kept from the
 * photo analysis and the quiz answers (both memory only). Without an analysis (a reload, or
 * arriving here directly) it asks the user to start with a photo. Changing an answer and coming
 * back recomputes the results. "Remember this result" saves the same numbers (M6c), and opening
 * them on /my-results rebuilds the same view.
 */
export function ResultsPage() {
  const t = useT();
  const router = useRouter();
  const summary = useAnalysisStore(selectSummary);
  const answers = useQuizStore((s) => s.answers);
  const guess = useQuizStore((s) => s.guess);
  const startOver = useFlowStore((s) => s.startOver);
  const result = useMemo(() => {
    if (!summary) return null;
    const { input, undertoneScore } = liveInput(summary, answers);
    return {
      view: buildViewFromInput(input, summary.skin, RECOMMEND_DATA, undertoneScore),
      saved: toSavedContent(input, summary.skin, answers),
    };
  }, [summary, answers]);

  function startAgain() {
    startOver();
    router.push("/analyze");
  }

  return (
    <>
      <FlowSteps current="result" />
      {result ? (
        <MotionRoot>
          <ResultsView
            view={result.view}
            calibrated={summary?.evidence.calibrated ?? false}
            remember={<RememberResult content={result.saved} />}
            guess={guess && <GuessCompare guess={guess} view={result.view} />}
            endAction={
              <button type="button" onClick={startAgain} className={BUTTON_TEXT}>
                {t("results.startAgain")}
              </button>
            }
          />
        </MotionRoot>
      ) : (
        <div className={`${CONTAINER_NARROW} py-12 md:py-20`}>
          <StartWithPhoto variant="page" />
        </div>
      )}
    </>
  );
}
