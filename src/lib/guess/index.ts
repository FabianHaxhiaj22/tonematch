/**
 * "Guess, then reveal" (M7.5d, D-044): the user's own guess at their undertone, compared with the
 * reading on the results page. Just for fun: the guess never changes the result, is kept in this
 * tab's memory only (src/store/quiz.ts) and is never saved, sent or shared. Pure.
 */
import type { UndertoneLabel } from "@/lib/analysis/undertone";
import { UNDERTONES } from "@/lib/recommend/schema";
import { BUCKET_CENTRE } from "@/lib/results";
import { GUESS_CLOSE_STEPS } from "./config";

export { GUESS_CLOSE_STEPS } from "./config";

/** The answers offered. "unsure" is a real answer (the card says so); no answer at all is null. */
export const UNDERTONE_GUESSES = ["cool", "neutral", "warm", "unsure"] as const;
export type UndertoneGuess = (typeof UNDERTONE_GUESSES)[number];

/**
 * - agree: the guess is the reading's own label.
 * - close: within GUESS_CLOSE_STEPS.
 * - apart: further.
 * - unsure: the user answered "Not sure".
 * - uncertain: the reading itself is below the confidence threshold ("Both can work"), so there
 *   is nothing firm to compare with.
 */
export type GuessOutcome = "agree" | "close" | "apart" | "unsure" | "uncertain";

/** Where each label sits on the cool → warm line, in steps. */
const STEP: Readonly<Record<UndertoneLabel, number>> = Object.fromEntries(
  UNDERTONES.map((label, i) => [label, i]),
) as Record<UndertoneLabel, number>;

export function compareGuess(
  guess: UndertoneGuess,
  reading: UndertoneLabel,
  uncertain: boolean,
): GuessOutcome {
  if (guess === "unsure") return "unsure";
  if (uncertain) return "uncertain";
  const steps = Math.abs(STEP[guess] - STEP[reading]);
  if (steps === 0) return "agree";
  return steps <= GUESS_CLOSE_STEPS ? "close" : "apart";
}

/** A point on the cool (0) → warm (1) line for an undertone score −1…+1. */
export function scalePosition(score: number): number {
  return (Math.max(-1, Math.min(1, score)) + 1) / 2;
}

/** Where a guess sits on that line: the middle of its undertone bucket. */
export function guessPosition(guess: Exclude<UndertoneGuess, "unsure">): number {
  return scalePosition(BUCKET_CENTRE[guess]);
}
