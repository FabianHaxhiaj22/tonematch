"use client";

import Link from "next/link";
import { BUTTON_PRIMARY } from "@/components/ui/buttons";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { PEOPLE } from "./config";
import { ContentPage, ContentSection, PROSE, TEXT_LINK } from "./ContentPage";

/**
 * /about (M6d): who we are, why we built ToneMatch, how it works, privacy first and how we build
 * it. Only facts from the repo (names and GitHub profiles, SPEC §18); bios, photos and other links
 * are placeholders the owners fill in themselves (`pnpm content:check` lists them).
 */
export function AboutPage() {
  const t = useT();
  return (
    <ContentPage
      meta={{ titleKey: "meta.about.title", descriptionKey: "meta.about.description" }}
      eyebrow={t("about.eyebrow")}
      title={t("about.title")}
      lede={<p>{t("about.lede")}</p>}
    >
      <ContentSection id="who" title={t("about.who.title")}>
        <p className={PROSE}>{t("about.who.body")}</p>
        <ul aria-label={t("about.people.label")} className="mt-10 grid gap-6 md:grid-cols-2">
          {PEOPLE.map((person) => {
            const k = (field: string) => `about.people.${person.id}.${field}` as MessageKey;
            const name = t(k("name"));
            return (
              <li key={person.id} className="gold-card flex flex-col gap-5 p-6 sm:flex-row md:p-8">
                {/* Photo placeholder: a framed circle until the owners add their photos. */}
                <div
                  data-placeholder
                  className="grid size-24 shrink-0 place-items-center rounded-full border border-line p-3 text-center text-[0.6875rem] leading-tight text-muted"
                >
                  {t(k("photo"))}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-[1.625rem] font-medium">{name}</h3>
                  <p className="mt-2 text-[0.9375rem] text-muted">{t(k("bio"))}</p>
                  <p className="mt-4 flex flex-wrap items-center gap-x-5 text-sm">
                    <a
                      href={person.github}
                      className="inline-flex min-h-11 items-center text-accent underline underline-offset-4"
                    >
                      {t("about.people.github")}
                      <span className="sr-only">: {name}</span>
                    </a>
                    <span className="text-muted">{t(k("links"))}</span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </ContentSection>

      <ContentSection id="why" title={t("about.why.title")}>
        <div className={PROSE}>
          <p>{t("about.why.body")}</p>
          <p>{t("about.why.personal")}</p>
        </div>
      </ContentSection>

      <ContentSection id="how" title={t("about.how.title")}>
        <div className={PROSE}>
          <p>{t("about.how.body")}</p>
          <p>
            <Link href="/guide" className={TEXT_LINK}>
              {t("about.how.link")}
            </Link>
          </p>
        </div>
      </ContentSection>

      <ContentSection id="privacy" title={t("about.privacy.title")}>
        <div className={PROSE}>
          <p>{t("about.privacy.body")}</p>
          <p>
            <Link href="/faq#privacy" className={TEXT_LINK}>
              {t("about.privacy.link")}
            </Link>
          </p>
        </div>
      </ContentSection>

      <ContentSection id="build" title={t("about.ai.title")}>
        <p className={PROSE}>{t("about.ai.body")}</p>
      </ContentSection>

      <ContentSection id="try" title={t("about.cta.title")}>
        <Link href="/" className={BUTTON_PRIMARY}>
          {t("results.empty.action")}
        </Link>
      </ContentSection>
    </ContentPage>
  );
}
