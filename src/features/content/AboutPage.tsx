"use client";

import Link from "next/link";
import { BUTTON_PRIMARY } from "@/components/ui/buttons";
import { InViewReveal } from "@/components/motion/InViewReveal";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import type { PipelineSample } from "@/lib/pipeline/sample";
import { Pipeline } from "@/features/pipeline/Pipeline";
import { BUILD_STACK, PEOPLE } from "./config";
import { ContentPage, ContentSection, PROSE, TEXT_LINK } from "./ContentPage";

/** Major versions of the framework, for the "How we build it" chips (read from package.json). */
export type StackVersions = { next: string; react: string };

const CARD_TITLE = "font-display text-[1.875rem] leading-tight font-medium";

/**
 * /about (M6d; reworked in M7.5e, D-044): who we are, then "How it works" as the six-step
 * pipeline, why we built it and how we build it side by side, and privacy in two sentences (the
 * details live in the FAQ). Only facts from the repo (names and GitHub profiles, SPEC §18); bios,
 * photos and other links are placeholders the owners fill in (`pnpm content:check` lists them).
 */
export function AboutPage({
  sample,
  metalCount,
  versions,
}: {
  sample: PipelineSample;
  metalCount: number;
  versions: StackVersions;
}) {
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
        <ul aria-label={t("about.people.label")} className="mt-8 grid gap-4 md:grid-cols-2">
          {PEOPLE.map((person) => {
            const k = (field: string) => `about.people.${person.id}.${field}` as MessageKey;
            const name = t(k("name"));
            return (
              <li key={person.id} className="tm-card flex flex-col gap-5 p-6 sm:flex-row">
                {/* Photo placeholder: a framed circle until the owners add their photos. */}
                <div
                  data-placeholder
                  className="grid size-20 shrink-0 place-items-center rounded-full bg-sunken p-3 text-center text-[0.6875rem] leading-tight text-muted"
                >
                  {t(k("photo"))}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-[1.625rem] font-medium">{name}</h3>
                  <p className="mt-2 text-[0.9375rem] text-muted">{t(k("bio"))}</p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-5 text-sm">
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

      <ContentSection id="how" eyebrow={t("about.how.title")} title={t("pipeline.title")}>
        <p className="max-w-[42rem] text-muted">{t("pipeline.lede")}</p>
        <Pipeline sample={sample} metalCount={metalCount} labelledBy="how-title" />
        <p className="mt-6">
          <Link href="/guide" className={TEXT_LINK}>
            {t("about.how.link")}
          </Link>
        </p>
      </ContentSection>

      <InViewReveal className="grid gap-4 border-t border-line py-12 md:grid-cols-2 md:py-16">
        <section id="why" aria-labelledby="why-title" className="tm-card scroll-mt-8 p-6 md:p-7">
          <h2 id="why-title" className={CARD_TITLE}>
            {t("about.why.title")}
          </h2>
          <div className="mt-3 grid gap-3 text-[0.9375rem] leading-relaxed text-muted">
            <p>{t("about.why.body")}</p>
            <p>{t("about.why.personal")}</p>
          </div>
        </section>
        <section
          id="build"
          aria-labelledby="build-title"
          className="tm-card scroll-mt-8 p-6 md:p-7"
        >
          <h2 id="build-title" className={CARD_TITLE}>
            {t("about.ai.title")}
          </h2>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">{t("about.ai.body")}</p>
          <ul aria-label={t("about.ai.stack.label")} className="mt-5 flex flex-wrap gap-2">
            {BUILD_STACK.map((item) => (
              <li
                key={item}
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-[0.8125rem]"
              >
                {t(`about.ai.stack.${item}` as MessageKey, versions)}
              </li>
            ))}
          </ul>
        </section>
      </InViewReveal>

      <InViewReveal>
        <section
          id="privacy"
          aria-labelledby="privacy-title"
          className="tm-card scroll-mt-8 p-6 md:p-7"
        >
          <h2 id="privacy-title" className={CARD_TITLE}>
            {t("about.privacy.title")}
          </h2>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
            {t("about.privacy.body")}{" "}
            <Link href="/faq#privacy" className={TEXT_LINK}>
              {t("about.privacy.link")}
            </Link>
          </p>
        </section>
      </InViewReveal>

      <ContentSection id="try" title={t("about.cta.title")} className="mt-12">
        <Link href="/" className={BUTTON_PRIMARY}>
          {t("results.empty.action")}
        </Link>
      </ContentSection>
    </ContentPage>
  );
}
