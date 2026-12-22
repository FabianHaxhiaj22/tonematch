"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { BUTTON_OUTLINE, BUTTON_PRIMARY } from "@/components/ui/buttons";
import { translator, type MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import type { ResultsView } from "@/lib/results";
import {
  CARD_FILE_NAMES,
  CARD_SIZE_IDS,
  CARD_SIZES,
  cardContent,
  cardSummary,
  type CardContent,
  type CardSize,
} from "@/lib/share";
import { useLocaleStore } from "@/store/locale";
import { PNG_TYPE } from "./config";
import { renderCard } from "./drawCard";

type Card = { content: CardContent; size: CardSize; blob: Blob; url: string };

/** True when the browser can share this file through the system share sheet. */
function canShareFile(file: File | null): boolean {
  if (!file || typeof navigator === "undefined" || typeof navigator.canShare !== "function") {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * "Share your result" (M6c): a result card made on this device, as a Story (1080 × 1920) or a
 * Square (1080 × 1080) PNG, in the page's language. Download is always offered; Share only when
 * the browser can share files (`navigator.canShare`). The card is made from the view's numbers
 * and strings (drawCard.ts), so no photo can be on it. Its object URL is revoked as soon as a new
 * card replaces it or the section goes away.
 */
/** `wide`: preview beside the controls from lg up (when nothing else shares the row). */
export function ShareCard({ view, wide = false }: { view: ResultsView; wide?: boolean }) {
  const t = useT();
  const headingId = useId();
  const [size, setSize] = useState<CardSize>("story");
  const locale = useLocaleStore((s) => s.locale);
  const content = useMemo(() => {
    const tr = translator(locale);
    return cardContent(view, (key, values) => tr(key as MessageKey, values));
  }, [view, locale]);
  const [card, setCard] = useState<Card | null>(null);
  const [failedFor, setFailedFor] = useState<{ content: CardContent; size: CardSize } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    renderCard(size, content).then(
      (blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setCard({ content, size, blob, url });
      },
      () => {
        if (!cancelled) setFailedFor({ content, size });
      },
    );
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [content, size]);

  const ready = card && card.content === content && card.size === size ? card : null;
  const failed = failedFor?.content === content && failedFor.size === size;
  const file = useMemo(
    () => (ready ? new File([ready.blob], CARD_FILE_NAMES[ready.size], { type: PNG_TYPE }) : null),
    [ready],
  );
  const shareable = canShareFile(file);
  const { width, height } = CARD_SIZES[size];

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: t("share.shareTitle") });
    } catch {
      // Cancelling the share sheet rejects with AbortError: nothing to report. Other failures
      // leave the user where they were, with Download still available.
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className={
        wide
          ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:content-start lg:gap-x-20"
          : undefined
      }
    >
      <h2
        id={headingId}
        className="font-display text-[clamp(2rem,4vw,3rem)] leading-tight font-normal"
      >
        {t("share.title")}
      </h2>
      <p className="mt-3 max-w-xl text-muted">{t("share.intro")}</p>

      <fieldset className="mt-6">
        <legend className="eyebrow">{t("share.format")}</legend>
        <div className="mt-3 flex flex-wrap gap-3">
          {CARD_SIZE_IDS.map((id) => (
            <label
              key={id}
              className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-control border bg-surface px-4 py-2 ${
                size === id ? "border-accent font-medium" : "border-line"
              }`}
            >
              <input
                type="radio"
                name={`${headingId}-size`}
                value={id}
                checked={size === id}
                onChange={() => setSize(id)}
                className="size-4 accent-[var(--tm-accent)]"
              />
              <span className="flex flex-col">
                {t(`share.${id}` as MessageKey)}
                <span className="text-[0.8125rem] font-normal text-muted">
                  {t(`share.${id}Hint` as MessageKey)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div
        className={`mt-6 flex flex-col gap-6 sm:flex-row sm:items-end ${wide ? "lg:contents" : ""}`}
      >
        <div
          className={`flex w-full max-w-[16rem] items-center justify-center overflow-hidden rounded-card border border-line bg-surface${wide ? " lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:max-w-[20rem]" : ""}`}
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          {ready ? (
            // A blob: URL made on this device; next/image would add nothing here.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={ready.url}
              alt={t("share.previewAlt", { summary: cardSummary(content) })}
              width={width}
              height={height}
              data-card-size={size}
              className="h-full w-full object-contain"
            />
          ) : (
            <p role="status" className="p-4 text-center text-[0.8125rem] text-muted">
              {failed ? t("share.failed") : t("share.preparing")}
            </p>
          )}
        </div>
        <div
          className={`flex flex-wrap gap-3 ${wide ? "lg:col-start-1 lg:mt-2 lg:self-start" : ""}`}
        >
          {ready ? (
            <a href={ready.url} download={CARD_FILE_NAMES[size]} className={BUTTON_PRIMARY}>
              {t("share.download")}
            </a>
          ) : (
            <button type="button" disabled className={`${BUTTON_PRIMARY} opacity-40`}>
              {t("share.download")}
            </button>
          )}
          {shareable && (
            <button type="button" onClick={share} className={BUTTON_OUTLINE}>
              {t("share.share")}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
