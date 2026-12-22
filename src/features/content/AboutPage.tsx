"use client";

import Link from "next/link";
import { BUTTON_PRIMARY } from "@/components/ui/buttons";
import { InViewReveal } from "@/components/motion/InViewReveal";
import { CountUp } from "@/features/about/CountUp";
import { Manifesto } from "@/features/about/Manifesto";
import { StackCards } from "@/features/about/StackCards";
import { TeamRows } from "@/features/about/TeamRows";
import { QUIZ_QUESTIONS } from "@/lib/analysis/undertone";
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
  gemCount,
  versions,
}: {
  sample: PipelineSample;
  metalCount: number;
  gemCount: number;
  versions: StackVersions;
}) {
  const t = useT();
  return (
    <ContentPage
      meta={{ titleKey: "meta.about.title", descriptionKey: "meta.about.description" }}
      eyebrow={t("about.eyebrow")}
      title={t("about.title")}
      lede={<p>{t("about.lede")}</p>}
      letters
    >
      <ContentSection id="who" title={t("about.who.title")}>
        <p className={PROSE}>{t("about.who.body")}</p>
        <TeamRows people={PEOPLE} />
      </ContentSection>

      <section aria-label={t("about.figures.label")} className="border-t border-line py-12">
        <dl className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {(
            [
              ["metals", metalCount],
              ["gemstones", gemCount],
              ["questions", QUIZ_QUESTIONS.length],
              ["uploads", 0],
            ] as const
          ).map(([key, n]) => (
            <div key={key}>
              <dt className="order-2 mt-2 text-[0.9375rem] text-muted">
                {t(`about.figures.${key}`)}
              </dt>
              <dd className="font-display text-[clamp(3rem,8vw,6rem)] leading-none">
                <CountUp end={n} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <ContentSection id="steps" title={t("landing.how.title")}>
        <StackCards />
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

      <Manifesto id="why" title={t("about.why.title")} text={t("about.why.body")}>
        <p className="max-w-[42rem] text-[0.9375rem] opacity-80">{t("about.why.personal")}</p>
      </Manifesto>

      <section id="build" aria-labelledby="build-title" className="border-t border-line py-12">
        <h2 id="build-title" className={CARD_TITLE}>
          {t("about.ai.title")}
        </h2>
        <p className="mt-3 max-w-[42rem] text-muted">{t("about.ai.body")}</p>
        <ul aria-label={t("about.ai.stack.label")} className="mt-5 flex flex-wrap gap-2">
          {BUILD_STACK.map((item) => (
            <li key={item} className="border border-ink px-3 py-1.5 text-[0.8125rem]">
              {t(`about.ai.stack.${item}` as MessageKey, versions)}
            </li>
          ))}
        </ul>
      </section>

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
