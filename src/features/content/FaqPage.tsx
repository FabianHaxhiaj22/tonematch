"use client";

import Link from "next/link";
import { ChevronIcon } from "@/components/icons";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { MAX_SAVED } from "@/lib/saved/config";
import { FAQ_GROUPS } from "./config";
import { ContentPage, ContentSection, TEXT_LINK } from "./ContentPage";

/** Values some answers need, from the config that owns them (never repeated in the text). */
const ANSWER_VALUES: Record<string, Record<string, number>> = { saved: { max: MAX_SAVED } };

/**
 * /faq (M6d): questions grouped under h2 headings, each a native <details> disclosure, so it
 * opens with a click, Enter or Space and needs no script or ARIA of our own. Product copy about
 * what the app does, not legal text: the privacy notice is /privacy (M8).
 */
export function FaqPage() {
  const t = useT();
  return (
    <ContentPage
      meta={{ titleKey: "meta.faq.title", descriptionKey: "meta.faq.description" }}
      eyebrow={t("faq.eyebrow")}
      title={t("faq.title")}
      lede={<p>{t("faq.lede")}</p>}
    >
      <div className="max-w-3xl">
        {FAQ_GROUPS.map((group) => (
          <ContentSection
            key={group.id}
            id={group.id}
            title={t(`faq.groups.${group.id}`)}
            className="md:py-12"
          >
            <div className="border-b border-line">
              {group.items.map((item) => (
                <details key={item} id={`faq-${item}`} className="group border-t border-line">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.0625rem] font-medium [&::-webkit-details-marker]:hidden">
                    {t(`faq.items.${item}.q` as MessageKey)}
                    <ChevronIcon className="shrink-0 text-accent motion-safe:transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="max-w-[42rem] pb-6 text-[0.9375rem] leading-relaxed text-muted">
                    {t(`faq.items.${item}.a` as MessageKey, ANSWER_VALUES[item])}
                  </p>
                </details>
              ))}
            </div>
          </ContentSection>
        ))}
        <p className="border-t border-line pt-10 text-[0.9375rem]">
          {t("faq.more")}{" "}
          <Link href="/contact" className={TEXT_LINK}>
            {t("faq.contactLink")}
          </Link>
        </p>
      </div>
    </ContentPage>
  );
}
