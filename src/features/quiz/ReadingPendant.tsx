import type { useT } from "@/i18n/useT";
import type { ReadingNow } from "@/lib/quiz";

/**
 * "Reading now" (M7.5, prototype C): the result so far, on the refine step's stage, updated with
 * every answer: the same label and confidence the results page will show. A polite, atomic status
 * region, so a screen reader reads the whole line once after each change. Without an analysis
 * there is nothing to read yet, so it says it appears after the photo. It takes its colour from
 * the stage, which is the sampled skin colour.
 */
export function ReadingPendant({
  reading,
  t,
}: {
  reading: ReadingNow | null;
  t: ReturnType<typeof useT>;
}) {
  return (
    <div role="status" aria-atomic="true" data-testid="reading-now">
      <span className="eyebrow block">{t("quiz.reading.label")}</span>
      {reading ? (
        <span key={`${reading.label}-${reading.percent}`} className="tm-rise mt-3 block">
          <span className="block font-display text-[clamp(1.75rem,4.5vw,4.5rem)] leading-[1.05]">
            {reading.uncertain ? t("results.uncertainTitle") : t(`tone.undertone.${reading.label}`)}
          </span>
          <span className="mt-3 block text-[0.9375rem]">
            {t("quiz.reading.confidence", { value: reading.percent })}
          </span>
        </span>
      ) : (
        <span className="mt-3 block font-display text-[clamp(1.75rem,3vw,2.75rem)] leading-tight">
          {t("quiz.reading.needPhoto")}
        </span>
      )}
    </div>
  );
}
