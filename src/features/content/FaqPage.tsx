"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { MessageKey } from "@/i18n/messages";
import { viewTransition } from "@/components/motion/viewTransition";
import { useT } from "@/i18n/useT";
import { highlight, matchesQuery } from "@/lib/faq";
import { MAX_SAVED } from "@/lib/saved/config";
import { useLocaleStore } from "@/store/locale";
import { FAQ_GROUPS } from "./config";
import { FAQ_DRAWINGS, FaqDrawing } from "./FaqDrawing";
import { FaqItem } from "./FaqItem";
import { ContentPage, ContentSection, TEXT_LINK } from "./ContentPage";

/** Values some answers need, from the config that owns them (never repeated in the text). */
const ANSWER_VALUES: Record<string, Record<string, number>> = { saved: { max: MAX_SAVED } };

const QUESTION_COUNT = FAQ_GROUPS.reduce((n, g) => n + g.items.length, 0);

/** Each question's number, the same whatever the filter shows. */
const NUMBERS: Record<string, number> = Object.fromEntries(
  FAQ_GROUPS.flatMap((g) => [...g.items]).map((item, i) => [item, i + 1]),
);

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
 * /faq (M6d; reworked in M7.5e, D-044, and in the redesign): a search box and topic filters, the
 * numbered questions grouped under h2 headings, and from 1024 px a side panel with the current
 * question's drawing (the answer stays under the question). One question is open at a time; they
 * open and close smoothly, the panel crossfades, and the
 * list slides into place when it is filtered; none of it moves with reduced motion. Searching
 * filters questions and answers (case and accents ignored), opens the ones that match, marks the
 * matches and says how many there are in a polite status line. Product copy, not legal text: the
 * privacy notice is /privacy (M8).
 */
export function FaqPage() {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string>("all");
  // The question opened last; opening one closes the others (not while searching).
  const [openId, setOpenId] = useState<string | null>(null);
  // The question in the side panel, and the one it is fading away from.
  const [panel, setPanel] = useState<{ id: string; prev: string | null }>({
    id: FAQ_GROUPS[0].items[0],
    prev: null,
  });
  const show = (id: string) => setPanel((p) => (p.id === id ? p : { id, prev: p.id }));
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
  // The panel never shows a question the filter has hidden.
  const visible = groups.flatMap((g) => g.items);
  const current = visible.find((item) => item.id === panel.id) ?? visible[0];
  const layers = [
    ...(panel.prev && panel.prev !== current?.id ? [{ id: panel.prev, leaving: true }] : []),
    ...(current ? [{ id: current.id, leaving: false }] : []),
  ];

  return (
    <ContentPage
      meta={{ titleKey: "meta.faq.title", descriptionKey: "meta.faq.description" }}
      eyebrow={t("faq.eyebrow")}
      title={t("faq.title")}
      lede={<p>{t("faq.lede")}</p>}
    >
      <div className="grid gap-x-12 lg:grid-cols-2 xl:gap-x-20">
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
              onChange={(e) => {
                const next = e.target.value;
                viewTransition(() => {
                  setQuery(next);
                  setOpenId(null);
                });
              }}
              placeholder={t("faq.search.placeholder")}
              autoComplete="off"
              enterKeyHint="search"
              data-testid="faq-search"
              className="min-h-16 w-full border-b border-ink bg-transparent py-3 pr-4 pl-11 font-display text-[clamp(1.125rem,1.7vw,1.625rem)] placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-search-cancel-button]:cursor-pointer [&::-webkit-search-cancel-button]:grayscale"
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
                onClick={() => viewTransition(() => setTopic(id))}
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
              <div>
                {group.items.map((item) => (
                  <FaqItem
                    key={item.id}
                    id={item.id}
                    number={NUMBERS[item.id]!}
                    question={<Marked text={item.q} query={query} locale={locale} />}
                    answer={<Marked text={item.a} query={query} locale={locale} />}
                    forceOpen={searching}
                    current={item.id === current?.id}
                    openId={openId}
                    onOpen={() => setOpenId(item.id)}
                    onShow={() => show(item.id)}
                  />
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
        {/* A drawing and the question, set large: decoration, hidden from screen readers. */}
        <aside
          aria-hidden="true"
          data-testid="faq-drawing"
          className="sticky top-24 hidden h-[calc(100svh-8rem)] max-h-[48rem] self-start overflow-hidden bg-sunken lg:grid"
        >
          {layers.map(({ id, leaving }) => (
            <div
              key={id}
              className={`col-start-1 row-start-1 flex min-h-0 flex-col justify-between gap-6 p-8 xl:p-12 ${leaving ? "tm-leave" : panel.prev ? "tm-enter" : ""}`}
            >
              <div className="tm-draw mx-auto flex min-h-0 w-[55%] max-w-72 flex-1 items-center [&>svg]:max-h-full [&>svg]:w-full">
                <FaqDrawing kind={FAQ_DRAWINGS[id as keyof typeof FAQ_DRAWINGS] ?? "sun"} />
              </div>
              <p className="font-display text-[clamp(1.5rem,2.2vw,2.25rem)] leading-tight">
                {t(`faq.items.${id}.q` as MessageKey)}
              </p>
            </div>
          ))}
        </aside>
      </div>
    </ContentPage>
  );
}
