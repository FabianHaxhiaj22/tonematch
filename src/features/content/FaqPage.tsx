"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { MessageKey } from "@/i18n/messages";
import { PlusIcon } from "@/components/icons";
import { useT } from "@/i18n/useT";
import { highlight, matchesQuery } from "@/lib/faq";
import { MAX_SAVED } from "@/lib/saved/config";
import { useLocaleStore } from "@/store/locale";
import { FAQ_GROUPS } from "./config";
import { FAQ_DRAWINGS, FaqDrawing } from "./FaqDrawing";
import { ContentPage, ContentSection, TEXT_LINK } from "./ContentPage";

/** Values some answers need, from the config that owns them (never repeated in the text). */
const ANSWER_VALUES: Record<string, Record<string, number>> = { saved: { max: MAX_SAVED } };

const QUESTION_COUNT = FAQ_GROUPS.reduce((n, g) => n + g.items.length, 0);

/** The text with the query's matches marked (ignoring case and accents).
 * The mark is light gold in both themes, so its text stays the light theme's ink (dark).
 */
function Marked({ text, query, locale }: { text: string; query: string; locale: string }) {
  return highlight(text, query, locale).map((s, i) =>
    s.hit ? (
      <mark key={i} className="rounded-[3px] bg-gold-b px-px text-[#1e1a17]">
        {s.text}
      </mark>
    ) : (
      s.text
    ),
  );
}

/**
 * /faq (M6d; reworked in M7.5e, D-044): a search box, then the questions grouped under h2
 * headings. Each question is a native <details> card, so it opens with a click, Enter or Space and
 * needs no ARIA of our own; every answer is in the server HTML. Searching filters questions and
 * answers (case and accents ignored), opens the ones that match, marks the matches and says how
 * many there are in a polite status line. Product copy, not legal text: the privacy notice is
 * /privacy (M8).
 */
export function FaqPage() {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string>("all");
  const [active, setActive] = useState<string>(FAQ_GROUPS[0].items[0]);
  const inputId = useId();
  const searching = query.trim() !== "";

  const groups = FAQ_GROUPS.filter((g) => topic === "all" || g.id === topic)
    .map((group) => ({
      id: group.id,
      items: group.items
        .map((item) => ({
          id: item,
          q: t(`faq.items.${item}.q` as MessageKey),
          a: t(`faq.items.${item}.a` as MessageKey, ANSWER_VALUES[item]),
        }))
        .filter(({ q, a }) => matchesQuery([q, a], query, locale)),
    }))
    .filter((g) => g.items.length > 0);
  const found = groups.reduce((n, g) => n + g.items.length, 0);
  const shown = query.trim();

  return (
    <ContentPage
      meta={{ titleKey: "meta.faq.title", descriptionKey: "meta.faq.description" }}
      eyebrow={t("faq.eyebrow")}
      title={t("faq.title")}
      lede={<p>{t("faq.lede")}</p>}
    >
      <div className="grid gap-x-16 lg:grid-cols-[minmax(0,44rem)_1fr]">
        <div className="min-w-0">
          <div role="search" className="relative">
            <label htmlFor={inputId} className="sr-only">
              {t("faq.search.label")}
            </label>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              id={inputId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("faq.search.placeholder")}
              autoComplete="off"
              enterKeyHint="search"
              data-testid="faq-search"
              className="min-h-16 w-full border-b border-ink bg-transparent py-3 pr-4 pl-11 font-display text-[clamp(1.5rem,3.4vw,2.5rem)] placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            />
          </div>
          <div
            role="group"
            aria-label={t("faq.filter.label")}
            className="mt-5 flex flex-wrap gap-2"
          >
            {(["all", ...FAQ_GROUPS.map((g) => g.id)] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={topic === id}
                onClick={() => setTopic(id)}
                className="eyebrow min-h-11 border border-ink px-4 transition-colors hover:bg-sunken aria-pressed:bg-ink aria-pressed:text-on-ink"
              >
                {id === "all" ? t("faq.filter.all") : t(`faq.groups.${id}`)}
              </button>
            ))}
          </div>
          <p role="status" data-testid="faq-count" className="mt-3 mb-8 text-sm text-muted">
            {!searching
              ? t("faq.search.all", { n: QUESTION_COUNT, groups: FAQ_GROUPS.length })
              : found === 1
                ? t("faq.search.one", { q: shown })
                : t("faq.search.many", { n: found, q: shown })}
          </p>

          {groups.map((group) => (
            <ContentSection
              key={group.id}
              id={group.id}
              title={t(`faq.groups.${group.id}`)}
              className="md:py-12"
            >
              <div className="grid gap-2">
                {group.items.map((item) => (
                  <details
                    key={item.id}
                    id={`faq-${item.id}`}
                    open={searching || undefined}
                    onToggle={(e) => e.currentTarget.open && setActive(item.id)}
                    onMouseEnter={() => setActive(item.id)}
                    onFocus={() => setActive(item.id)}
                    className="group scroll-mt-24 border border-line bg-surface"
                  >
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-card px-5 py-4 text-[1.0625rem] font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
                      <span>
                        <Marked text={item.q} query={query} locale={locale} />
                      </span>
                      <PlusIcon className="shrink-0 text-accent motion-safe:transition-transform group-open:rotate-45" />
                    </summary>
                    <p className="max-w-[42rem] px-5 pb-5 text-[0.9375rem] leading-relaxed text-muted">
                      <Marked text={item.a} query={query} locale={locale} />
                    </p>
                  </details>
                ))}
              </div>
            </ContentSection>
          ))}

          {found === 0 && (
            <p data-testid="faq-none" className="mt-8 border-l-2 border-accent py-2 pl-5">
              {t("faq.search.none")}{" "}
              <Link href="/contact" className={TEXT_LINK}>
                {t("faq.search.ask")}
              </Link>
            </p>
          )}

          <p className="mt-10 border-t border-line pt-10 text-[0.9375rem]">
            {t("faq.more")}{" "}
            <Link href="/contact" className={TEXT_LINK}>
              {t("faq.contactLink")}
            </Link>
          </p>
        </div>
        <aside
          aria-hidden="true"
          data-testid="faq-drawing"
          className="sticky top-28 hidden h-[min(60svh,30rem)] place-items-center self-start bg-sunken lg:grid"
        >
          <div key={active} className="tm-draw w-[60%]">
            <FaqDrawing kind={FAQ_DRAWINGS[active as keyof typeof FAQ_DRAWINGS] ?? "sun"} />
          </div>
        </aside>
      </div>
    </ContentPage>
  );
}
