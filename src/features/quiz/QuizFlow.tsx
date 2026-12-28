"use client";

/**
 * The refine step: the 4-question undertone quiz (SPEC §6.6), in the analyse loop's split layout.
 * The stage is the sampled skin colour with the result so far ("Reading now"); beside it, one
 * question per screen as a native radio group (keyboard and screen-reader support for free) laid
 * out as 2×2 visual answer cards, with pearls on a chain for progress and as a way to any
 * question. Choosing an answer never moves on by itself (WCAG 2.2 3.2.2 On Input): the card is
 * marked and Next becomes active. Questions slide in when motion is allowed. Strings come from
 * the en/sq message files; the language comes from the header switch (src/store/locale.ts) until
 * M8. The summary leads to the results, or to the photo step when there's no analysis yet.
 */
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FlowSteps } from "@/components/layout/FlowSteps";
import { DURATION_S, EASE_OUT } from "@/components/motion/config";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { BUTTON_OUTLINE, BUTTON_PRIMARY, BUTTON_TEXT } from "@/components/ui/buttons";
import { Split } from "@/features/analyze/Split";
import { StartWithPhoto } from "@/features/results/StartWithPhoto";
import { type MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import {
  QUIZ_ANSWERS,
  QUIZ_QUESTIONS,
  type QuizAnswer,
  type QuizQuestion,
} from "@/lib/analysis/undertone";
import { contrastRatio, type Lab } from "@/lib/color";
import { answerArt, artSkin, labHex, readingNow } from "@/lib/quiz";
import { selectSummary, useAnalysisStore } from "@/store/analysis";
import { useFlowStore } from "@/store/flow";
import { SUMMARY_STEP, useQuizStore } from "@/store/quiz";
import { AnswerArt } from "./AnswerArt";
import { PearlChain } from "./PearlChain";
import { ReadingPendant } from "./ReadingPendant";

const answerKey = (q: QuizQuestion, a: QuizAnswer) => `quiz.questions.${q}.${a}` as MessageKey;
const promptKey = (q: QuizQuestion) => `quiz.questions.${q}.prompt` as MessageKey;

/** Back/Next: the standard button shapes, dimmed while disabled. */
const DISABLED = "disabled:cursor-not-allowed disabled:opacity-40";

/** How far a new question slides in from (px), towards the direction of travel. */
const QUESTION_SLIDE_PX = 32;

/** Below this the stage sits above the questions instead of beside them (Split). */
const STACKED_QUERY = "(max-width: 1023px)";

export function QuizFlow() {
  return (
    <MotionRoot>
      <Refine />
    </MotionRoot>
  );
}

function Refine() {
  const { answers, step, answer, goTo } = useQuizStore();
  const startOver = useFlowStore((s) => s.startOver);
  const summary = useAnalysisStore(selectSummary);
  const t = useT();
  const headingRef = useRef<HTMLHeadingElement | HTMLLegendElement | null>(null);
  const firstRender = useRef(true);
  // Direction of the last move (1 forward, −1 back) for the slide; 0 until the first move.
  // Adjusted during render when the step changes (React's "previous render" pattern).
  const [shownStep, setShownStep] = useState(step);
  const [direction, setDirection] = useState(0);
  if (step !== shownStep) {
    setShownStep(step);
    setDirection(step > shownStep ? 1 : -1);
  }

  // Move focus to the new question (or the summary) so screen readers announce it.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const heading = headingRef.current;
    const stacked = window.matchMedia?.(STACKED_QUERY).matches ?? false;
    heading?.focus({ preventScroll: stacked });
    // On a phone, bring the question to the top so its answers and Next fit on the screen.
    if (stacked) heading?.scrollIntoView?.({ block: "start", behavior: "instant" });
  }, [step]);

  const skin = artSkin(summary?.skin ?? null);
  const reading = summary ? readingNow(summary, answers) : null;

  const stageHex = summary ? labHex(skin) : null;
  const onSkin =
    stageHex && contrastRatio("#ffffff", stageHex) > contrastRatio("#000000", stageHex)
      ? "#fff"
      : "#151413";

  return (
    <>
      <FlowSteps current="refine" />
      <Split
        stageClassName={stageHex ? "motion-safe:transition-colors" : "bg-sunken"}
        stageStyle={stageHex ? { background: stageHex, color: onSkin } : undefined}
        stage={
          <div className="flex flex-1 flex-col justify-between gap-3 px-4 py-6 md:px-12 lg:gap-8 lg:py-14">
            <p className="eyebrow hidden lg:block">{t("results.hero.sampled")}</p>
            <ReadingPendant reading={reading} t={t} />
            <p className="max-w-md text-[0.875rem]">{t("quiz.privacy")}</p>
          </div>
        }
      >
        <p className="eyebrow text-muted">{t("quiz.eyebrow")}</p>
        <h1 className="display-section mt-2 mb-3 font-normal">{t("quiz.title")}</h1>

        {step < SUMMARY_STEP ? (
          <>
            <PearlChain
              answered={QUIZ_QUESTIONS.map((q) => answers[q] !== undefined)}
              current={step}
              label={(i) => t("quiz.goTo", { number: i + 1 })}
              onSelect={goTo}
            />
            <Question
              key={QUIZ_QUESTIONS[step]}
              step={step}
              direction={direction}
              skin={skin}
              headingRef={headingRef}
              t={t}
              selected={answers[QUIZ_QUESTIONS[step]!]}
              onSelect={(a) => answer(QUIZ_QUESTIONS[step]!, a)}
              onBack={() => goTo(step - 1)}
              onNext={() => goTo(step + 1)}
            />
          </>
        ) : (
          <section aria-labelledby="quiz-summary" className="tm-enter mt-2">
            <h2
              id="quiz-summary"
              ref={headingRef as React.Ref<HTMLHeadingElement>}
              tabIndex={-1}
              className="font-display text-[2rem] focus:outline-none"
            >
              {t("quiz.summary.title")}
            </h2>
            <ol className="mt-4 border-t border-line">
              {QUIZ_QUESTIONS.map((q, i) => {
                const a = answers[q];
                return (
                  <li
                    key={q}
                    className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line py-4"
                  >
                    <div className="min-w-0 flex-1 basis-60">
                      <p className="text-sm text-muted">{t(promptKey(q))}</p>
                      <p className="mt-1 font-medium">
                        {a && a !== "unsure" ? t(answerKey(q, a)) : t("quiz.summary.skipped")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-label={t("quiz.summary.changeQuestion", { number: i + 1 })}
                      className={BUTTON_TEXT}
                    >
                      {t("quiz.summary.change")}
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="mt-6 text-muted">{t("quiz.summary.later")}</p>
            <div className="mt-8">
              {summary ? (
                <Link href="/results" className={BUTTON_PRIMARY}>
                  {t("quiz.summary.seeResults")}
                </Link>
              ) : (
                <StartWithPhoto variant="inline" />
              )}
            </div>
            <button type="button" onClick={startOver} className={`${BUTTON_TEXT} mt-6`}>
              {t("quiz.summary.restart")}
            </button>
          </section>
        )}
      </Split>
    </>
  );
}

function Question({
  step,
  direction,
  skin,
  headingRef,
  t,
  selected,
  onSelect,
  onBack,
  onNext,
}: {
  step: number;
  direction: number;
  skin: Lab;
  headingRef: React.RefObject<HTMLHeadingElement | HTMLLegendElement | null>;
  t: ReturnType<typeof useT>;
  selected: QuizAnswer | undefined;
  onSelect: (a: QuizAnswer) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const q = QUIZ_QUESTIONS[step]!;
  const last = step === QUIZ_QUESTIONS.length - 1;
  const reduced = useReducedMotion();
  const slide = direction !== 0 && !reduced;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (selected) onNext();
      }}
    >
      <m.div
        initial={slide ? { opacity: 0, x: QUESTION_SLIDE_PX * direction } : false}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: DURATION_S.base, ease: EASE_OUT }}
      >
        {step === 0 && <p className="mb-4 text-muted">{t("quiz.intro")}</p>}
        <fieldset>
          <legend
            ref={headingRef as React.Ref<HTMLLegendElement>}
            tabIndex={-1}
            className="focus:outline-none"
          >
            <span className="eyebrow block text-accent">
              {t("quiz.progress", { current: step + 1, total: QUIZ_QUESTIONS.length })}
            </span>
            <span className="mt-2 block font-display text-[clamp(1.5rem,2.4vw,2rem)] leading-tight">
              {t(promptKey(q))}
            </span>
          </legend>
          {/* The cards arrive one by one on a new question, never on the first paint. */}
          <div
            className={`mt-4 grid grid-cols-2 gap-3 sm:gap-4 ${direction !== 0 ? "tm-enter" : ""}`}
          >
            {QUIZ_ANSWERS.map((a) => (
              <label
                key={a}
                className="group relative flex cursor-pointer flex-col gap-2.5 border border-line bg-surface p-3 pb-4 hover:border-ink has-checked:border-ink has-checked:shadow-[0_0_0_2px_var(--tm-ink)] has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-focus motion-safe:transition-[translate,border-color,box-shadow] motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-translate-y-1 motion-safe:has-checked:-translate-y-1 sm:p-3 sm:pb-3"
              >
                <input
                  type="radio"
                  name={q}
                  value={a}
                  checked={selected === a}
                  onChange={() => onSelect(a)}
                  className="absolute inset-0 m-0 cursor-pointer opacity-0"
                />
                <span className="block aspect-video overflow-hidden lg:aspect-[5/2] bg-sunken text-ink motion-safe:[&>svg]:transition-transform motion-safe:[&>svg]:duration-500 motion-safe:group-has-checked:[&>svg]:scale-110">
                  <AnswerArt art={answerArt(q, a, skin)} />
                </span>
                <span className="pr-8 font-display text-[1.375rem] leading-tight">
                  {t(answerKey(q, a))}
                </span>
                <CheckMark />
              </label>
            ))}
          </div>
        </fieldset>
      </m.div>
      <div className="mt-5 flex justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          disabled={step === 0}
          className={`${BUTTON_OUTLINE} ${DISABLED}`}
        >
          {t("quiz.back")}
        </button>
        <button type="submit" disabled={!selected} className={`${BUTTON_PRIMARY} ${DISABLED}`}>
          {last ? t("quiz.finish") : t("quiz.next")}
        </button>
      </div>
    </form>
  );
}

/** The tick in the card's corner: an empty ring, filled in accent with a drawn tick when chosen. */
function CheckMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="absolute right-3 bottom-3.5 size-[22px]"
    >
      <circle
        cx="12"
        cy="12"
        r="11"
        className="fill-none stroke-line [stroke-width:1.4] group-has-checked:fill-accent group-has-checked:stroke-accent"
      />
      <path
        d="M7 12.5l3.2 3.2L17 9"
        className="fill-none stroke-on-ink [stroke-dasharray:16] [stroke-dashoffset:16] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2] group-has-checked:[stroke-dashoffset:0] motion-safe:transition-[stroke-dashoffset] motion-safe:delay-50 motion-safe:duration-300"
      />
    </svg>
  );
}
