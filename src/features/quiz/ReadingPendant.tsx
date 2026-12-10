import type { useT } from "@/i18n/useT";
import type { ReadingNow } from "@/lib/quiz";

/**
 * "Reading now" (M7.5, prototype C): a pendant beside the title that shows the result so far,
 * updated with every answer: the same label and confidence the results page will show. A polite,
 * atomic status region, so a screen reader reads the whole line once after each change. Without
 * an analysis there is nothing to read yet, so it says it appears after the photo.
 */
export function ReadingPendant({
  reading,
  skinHex,
  t,
}: {
  reading: ReadingNow | null;
  skinHex: string;
  t: ReturnType<typeof useT>;
}) {
  return (
    <div className="flex items-center gap-3 rounded-full border border-line bg-surface py-2.5 pr-5 pl-3 shadow-card">
      <span
        aria-hidden="true"
        className="size-7 shrink-0 rounded-full shadow-[inset_0_-3px_6px_rgb(0_0_0/20%)] motion-safe:transition-colors motion-safe:duration-500"
        style={{ background: reading ? skinHex : "var(--tm-line)" }}
      />
      <div role="status" aria-atomic="true" data-testid="reading-now">
        <span className="eyebrow block text-accent">{t("quiz.reading.label")}</span>
        {reading ? (
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-display text-2xl leading-tight font-medium">
              {reading.uncertain
                ? t("results.uncertainTitle")
                : t(`tone.undertone.${reading.label}`)}
            </span>
            <span className="text-[0.8125rem] text-muted">
              {t("quiz.reading.confidence", { value: reading.percent })}
            </span>
          </span>
        ) : (
          <span className="text-[0.8125rem] text-muted">{t("quiz.reading.needPhoto")}</span>
        )}
      </div>
    </div>
  );
}
