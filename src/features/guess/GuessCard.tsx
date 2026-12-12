"use client";

/**
 * "Just for fun: what do you think your undertone is?" (M7.5d, D-044). An optional card shown
 * before the photo is chosen, so the guess is made before any reading appears (the scan panel
 * shows a photo-only dial, and the refine step a "Reading now" pendant). The answer goes to the
 * quiz store (memory only) and is shown next to the reading on the results page. It never changes
 * the result and is never saved.
 *
 * A native radio group laid out as chips: keyboard and screen readers work as usual, and nothing
 * happens on selection except a short polite confirmation.
 */
import { useId } from "react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { UNDERTONE_GUESSES, type UndertoneGuess } from "@/lib/guess";
import { useQuizStore } from "@/store/quiz";

const label = (g: UndertoneGuess): MessageKey =>
  g === "unsure" ? "guess.unsure" : (`undertone.${g}` as MessageKey);

export function GuessCard({ className = "" }: { className?: string }) {
  const t = useT();
  const id = useId();
  const guess = useQuizStore((s) => s.guess);
  const setGuess = useQuizStore((s) => s.setGuess);
  return (
    <fieldset
      data-testid="guess-card"
      className={`rounded-card border border-line bg-surface p-5 ${className}`}
    >
      <legend className="sr-only">{t("guess.title")}</legend>
      <p aria-hidden="true" className="font-display text-[1.5rem] leading-tight">
        {t("guess.title")}
      </p>
      <p id={`${id}-hint`} className="mt-1.5 text-[0.875rem] text-muted">
        {t("guess.hint")}
      </p>
      <div className="mt-4 flex flex-wrap gap-2" aria-describedby={`${id}-hint`}>
        {UNDERTONE_GUESSES.map((g) => (
          <label
            key={g}
            className="relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line px-4 text-sm has-checked:border-accent has-checked:bg-accent has-checked:text-on-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus motion-safe:transition-colors"
          >
            <input
              type="radio"
              name={`${id}-guess`}
              value={g}
              checked={guess === g}
              onChange={() => setGuess(g)}
              className="absolute inset-0 m-0 cursor-pointer opacity-0"
            />
            {t(label(g))}
          </label>
        ))}
      </div>
      <p role="status" className="mt-3 min-h-5 text-[0.8125rem] text-muted">
        {guess ? t("guess.noted") : ""}
      </p>
    </fieldset>
  );
}
