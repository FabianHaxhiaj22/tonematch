"use client";

/**
 * "Your guess and the reading" (M7.5d, D-044): the user's own undertone guess and ToneMatch's
 * reading as two markers on one cool → warm line, with a plain sentence about how they compare.
 * Shown on the live result only, when the user answered the guess card; never saved or shared.
 * The reading's marker glides to its place when motion is allowed.
 */
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { DURATION_S, EASE_OUT } from "@/components/motion/config";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { compareGuess, guessPosition, scalePosition, type UndertoneGuess } from "@/lib/guess";
import type { ResultsView } from "@/lib/results";

const key = (k: string) => k as MessageKey;

/**
 * A marker's label is centred on it, except near the ends of the line, where it lines up with the
 * marker's outer side so it never runs off the card on a phone (positions in %).
 */
const LABEL_EDGE_PCT = 25;
function labelAlign(at: number): string {
  if (at < LABEL_EDGE_PCT) return "left-0 -translate-x-2.5";
  if (at > 100 - LABEL_EDGE_PCT) return "right-0 translate-x-2.5";
  return "left-1/2 -translate-x-1/2";
}

export function GuessCompare({
  guess,
  view,
}: {
  guess: UndertoneGuess;
  view: Pick<ResultsView, "undertone" | "undertoneScore" | "uncertain">;
}) {
  const t = useT();
  const reduced = useReducedMotion();
  const outcome = compareGuess(guess, view.undertone, view.uncertain);
  const reading = t(key(`undertone.${view.undertone}`));
  const guessLabel = guess === "unsure" ? t("guess.unsure") : t(key(`undertone.${guess}`));
  const readingAt = scalePosition(view.undertoneScore) * 100;
  const guessAt = guess === "unsure" ? null : guessPosition(guess) * 100;
  const sentence =
    outcome === "unsure"
      ? t("results.guess.unsure", { reading })
      : t(key(`results.guess.${outcome}`));

  return (
    <section
      aria-labelledby="results-guess"
      data-testid="guess-compare"
      data-outcome={outcome}
      className="mx-auto mt-10 max-w-3xl overflow-x-clip rounded-card border border-line bg-surface p-6 shadow-card"
    >
      <h2 id="results-guess" className="eyebrow text-accent">
        {t("results.guess.title")}
      </h2>
      <div
        role="img"
        aria-label={
          guessAt === null
            ? t("results.guess.unsure", { reading })
            : t("results.guess.label", { guess: guessLabel, reading })
        }
        className="relative mx-1.5 mt-12 mb-9 h-2.5 rounded-full bg-[linear-gradient(90deg,#c98a9a,#e9d9c3_50%,#d9b45e)]"
      >
        {guessAt !== null && (
          <span
            data-marker="guess"
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${guessAt}%` }}
          >
            <span
              className={`absolute bottom-6 text-[0.8125rem] whitespace-nowrap ${labelAlign(guessAt)}`}
            >
              {t("results.guess.you", { guess: guessLabel })}
            </span>
            <span className="block size-5 rounded-full border-[3px] border-ink bg-surface" />
          </span>
        )}
        {/* The reading's marker: a full-width layer moved by transform only (a percentage of
            its own width is a percentage of the line), from the middle to the reading. */}
        <m.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          initial={reduced ? false : { x: "0%" }}
          animate={{ x: `${readingAt - 50}%` }}
          transition={{ duration: DURATION_S.slow, ease: EASE_OUT }}
        >
          <span
            data-marker="reading"
            data-at={Math.round(readingAt)}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <span className="block size-5 rounded-full border-[3px] border-surface bg-accent shadow-[0_0_0_1px_var(--tm-ink)]" />
            <span
              className={`absolute top-6 text-[0.8125rem] font-medium whitespace-nowrap text-accent ${labelAlign(readingAt)}`}
            >
              {t("results.guess.reading", { reading })}
            </span>
          </span>
        </m.span>
      </div>
      <div
        aria-hidden="true"
        className="flex justify-between text-[0.6875rem] tracking-[0.16em] text-muted uppercase"
      >
        <span>{t("undertone.cool")}</span>
        <span>{t("undertone.neutral")}</span>
        <span>{t("undertone.warm")}</span>
      </div>
      <p className="mt-5">{sentence}</p>
      {outcome === "apart" || outcome === "close" ? (
        <p className="mt-1.5 text-[0.875rem] text-muted">{t("results.guess.why")}</p>
      ) : null}
    </section>
  );
}
