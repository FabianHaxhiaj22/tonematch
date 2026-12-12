/**
 * Quiz state (SPEC §4: Zustand for the analysis flow). In memory only: nothing is written to
 * storage or sent anywhere. Answers are reset when the tab closes or on "Start again"
 * (`startOver` in ./flow). The language lives in ./locale.
 *
 * The undertone guess (M7.5d, D-044) lives here too: the user's own guess, shown next to the
 * reading on the results page. It never changes the result and is never saved (not part of
 * "Remember this result"); it survives choosing another photo and is cleared by "Start again".
 */
import { create } from "zustand";
import {
  QUIZ_QUESTIONS,
  type QuizAnswer,
  type QuizAnswers,
  type QuizQuestion,
} from "@/lib/analysis/undertone";
import type { UndertoneGuess } from "@/lib/guess";

/** Steps 0–3 are the questions; step 4 (= QUIZ_QUESTIONS.length) is the summary. */
export const SUMMARY_STEP = QUIZ_QUESTIONS.length;

type QuizState = {
  answers: QuizAnswers;
  step: number;
  /** The user's guess, or null when they haven't answered (the card is optional). */
  guess: UndertoneGuess | null;
  answer: (question: QuizQuestion, value: QuizAnswer) => void;
  goTo: (step: number) => void;
  setGuess: (guess: UndertoneGuess) => void;
  reset: () => void;
};

export const useQuizStore = create<QuizState>()((set) => ({
  answers: {},
  step: 0,
  guess: null,
  answer: (question, value) => set((s) => ({ answers: { ...s.answers, [question]: value } })),
  goTo: (step) => set({ step: Math.max(0, Math.min(SUMMARY_STEP, step)) }),
  setGuess: (guess) => set({ guess }),
  reset: () => set({ answers: {}, step: 0, guess: null }),
}));
