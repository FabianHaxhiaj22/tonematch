"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BUTTON_PRIMARY } from "@/components/ui/buttons";
import gemstonesFile from "@/data/gemstones.json";
import metalsFile from "@/data/metals.json";
import { Gem } from "@/components/brand/Gem";
import { GEM_STOPS, type GemStone } from "@/components/brand/gems";
import { Ring, type RingMetal } from "@/components/brand/Ring";
import { GuideIndex } from "@/features/guide/GuideIndex";
import { MetalBars } from "@/features/guide/MetalBars";
import { MixingRings } from "@/features/guide/MixingRings";
import { UndertoneGrid } from "@/features/guide/UndertoneGrid";
import { UndertoneRing } from "@/features/guide/UndertoneRing";
import { PhotoTipsList } from "@/features/photo/PhotoTips";
import { MstCredit } from "@/features/results/MstCredit";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { DEPTH_SCALE, OVERALL_MAX_UNCALIBRATED } from "@/lib/analysis/config";
import { depthBands, groupByPalette } from "@/lib/guide";
import { LOW_CONFIDENCE_THRESHOLD } from "@/lib/recommend/config";
import type { GemstonesFile, MetalsFile, Tier } from "@/lib/recommend/schema";
import { GUIDE_SECTIONS, type GuideSection } from "./config";
import { ContentPage, ContentSection, PROSE } from "./ContentPage";

/**
 * The data files, read as they are: `pnpm validate:data` checks them with Zod at build time, so
 * the guide doesn't load Zod in the browser (the results page does, D-039). Only types are taken
 * from the schema.
 */
const METALS = [...(metalsFile as MetalsFile).metals].sort((a, b) => a.order - b.order);
const GEMSTONES = (gemstonesFile as GemstonesFile).gemstones;

/** Tier order, as on the results page (the schema's TIERS, without loading Zod). */
const TIERS = ["best", "good", "care"] as const satisfies readonly Tier[];

/** Message keys stored in the data files (validated by `pnpm validate:data`). */
const key = (k: string) => k as MessageKey;

/** Each section's heading, also used for the "On this page" links. */
const SECTION_TITLE: Record<GuideSection, MessageKey> = {
  undertone: "guide.undertone.title",
  depth: "guide.depth.title",
  metals: "guide.metals.title",
  gemstones: "guide.gems.title",
  reading: "guide.reading.title",
  "photo-tips": "photo.tips.title",
};

const SUBHEADING = "font-display text-[1.625rem] font-medium";

/**
 * /guide, "Metals & undertones" (M6d): what an undertone is and its limits, depth and the MST
 * scale, every metal and gemstone in the data with its swatch, how to read a result, and the
 * photo tips. Style guidance, never a measurement (SPEC §1).
 */
export function GuidePage({ extra }: { extra?: ReactNode }) {
  const t = useT();
  const toc = <GuideIndex sections={GUIDE_SECTIONS} titles={SECTION_TITLE} />;

  return (
    <ContentPage
      meta={{ titleKey: "meta.guide.title", descriptionKey: "meta.guide.description" }}
      eyebrow={t("guide.eyebrow")}
      title={t("guide.title")}
      lede={<p>{t("guide.lede")}</p>}
      aside={toc}
      display
    >
      {/* ── Undertone ─────────────────────────────────────────────────────────── */}
      <ContentSection id="undertone" title={t(SECTION_TITLE.undertone)}>
        <div className={PROSE}>
          <p>{t("guide.undertone.body")}</p>
          <p>{t("guide.undertone.rule")}</p>
        </div>
        <h3 className={`${SUBHEADING} mt-10`}>{t("guide.undertone.limitsTitle")}</h3>
        <ul className="mt-4 grid max-w-[42rem] gap-3">
          {(["lighting", "cameras", "guidance"] as const).map((item) => (
            <li key={item} className="border-l border-accent pl-4 text-[0.9375rem] text-muted">
              {t(`guide.undertone.limits.${item}`)}
            </li>
          ))}
        </ul>
        <UndertoneGrid />
        <UndertoneRing />
      </ContentSection>

      {/* ── Depth and MST ─────────────────────────────────────────────────────── */}
      <ContentSection id="depth" title={t(SECTION_TITLE.depth)}>
        <p className={PROSE}>{t("guide.depth.body")}</p>
        <h3 className="eyebrow mt-8">{t("guide.depth.labels")}</h3>
        <ol className="mt-3 grid max-w-[42rem] grid-cols-2 border-t border-line sm:grid-cols-3">
          {depthBands(DEPTH_SCALE).map((band) => (
            <li key={band.label} className="border-b border-line py-3 pr-4">
              <span className="block font-medium">{t(key(`depth.${band.label}`))}</span>
              <span className="block text-[0.8125rem] text-muted">
                {band.from === band.to
                  ? t("guide.depth.single", { value: band.from })
                  : t("guide.depth.range", { from: band.from, to: band.to })}
              </span>
            </li>
          ))}
        </ol>
        <div className={`${PROSE} mt-8`}>
          <p>{t("guide.depth.approx")}</p>
          <p className="border-l border-accent pl-4">{t("guide.depth.identity")}</p>
        </div>
        <MstCredit className="mt-6 max-w-[42rem]" />
      </ContentSection>

      {/* ── Metals ────────────────────────────────────────────────────────────── */}
      <ContentSection id="metals" title={t(SECTION_TITLE.metals)}>
        <p className={PROSE}>{t("guide.metals.intro")}</p>
        <ul className="mt-8 grid gap-x-10 md:grid-cols-2" data-guide-metals>
          {METALS.map((metal) => (
            <li
              key={metal.id}
              data-metal={metal.id}
              className="flex gap-4 border-t border-line py-6"
            >
              <span
                aria-hidden="true"
                data-swatch={metal.swatch.join(" ")}
                className="block w-16 shrink-0"
              >
                <Ring metal={metal.id as RingMetal} />
              </span>
              <div className="min-w-0">
                <p className="eyebrow text-[0.6875rem] text-accent">
                  {t(`guide.metals.family.${metal.family}`)}
                </p>
                <h3 className="mt-1 font-display text-2xl">{t(key(metal.nameKey))}</h3>
                <p className="mt-1 text-sm text-muted">
                  {t(key(`guide.metals.items.${metal.id}`))}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <MetalBars />
        <MixingRings body={t(key("guide.metals.items.mixed-metals"))} />
      </ContentSection>

      {/* ── Gemstones ─────────────────────────────────────────────────────────── */}
      <ContentSection id="gemstones" title={t(SECTION_TITLE.gemstones)}>
        <p className={PROSE}>{t("guide.gems.intro")}</p>
        {groupByPalette(GEMSTONES).map((group) => (
          <div key={group.palette} className="mt-10">
            <h3 className="eyebrow text-accent">{t(`guide.gems.palette.${group.palette}`)}</h3>
            <ul
              className="mt-4 grid grid-cols-2 gap-y-6 sm:grid-cols-3 lg:grid-cols-6"
              data-guide-gems={group.palette}
            >
              {group.items.map((gem) => (
                <li
                  key={gem.id}
                  data-gem={gem.id}
                  className="flex flex-col items-center gap-2 text-center"
                >
                  <span
                    data-swatch={gem.swatch}
                    aria-hidden="true"
                    className="tm-gem block size-20"
                  >
                    {gem.id in GEM_STOPS ? (
                      <Gem stone={gem.id as GemStone} className="size-full" />
                    ) : (
                      <span className="block size-full" style={{ background: gem.swatch }} />
                    )}
                  </span>
                  <span className="font-display text-2xl">{t(key(gem.nameKey))}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </ContentSection>

      {/* ── Reading a result ──────────────────────────────────────────────────── */}
      <ContentSection id="reading" title={t(SECTION_TITLE.reading)}>
        <h3 className={SUBHEADING}>{t("guide.reading.tiersTitle")}</h3>
        <dl className="mt-4 grid max-w-[42rem]">
          {TIERS.map((tier) => (
            <div
              key={tier}
              className="grid gap-1 border-t border-line py-4 sm:grid-cols-[11rem_1fr] sm:gap-6"
            >
              <dt className="eyebrow pt-0.5 text-accent">{t(`recommend.tiers.${tier}`)}</dt>
              <dd className="text-[0.9375rem] text-muted">{t(`guide.reading.tiers.${tier}`)}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 grid max-w-[42rem] gap-8">
          <div>
            <h3 className={SUBHEADING}>{t("results.confidence.label")}</h3>
            <p className="mt-2">
              {t("guide.reading.confidence", { max: Math.round(OVERALL_MAX_UNCALIBRATED * 100) })}
            </p>
          </div>
          <div>
            <h3 className={SUBHEADING}>{t("results.uncertainTitle")}</h3>
            <p className="mt-2">
              {t("guide.reading.both", { value: Math.round(LOW_CONFIDENCE_THRESHOLD * 100) })}
            </p>
          </div>
          <div>
            <h3 className={SUBHEADING}>{t("guide.reading.neutralTitle")}</h3>
            <p className="mt-2">{t("guide.reading.neutral")}</p>
          </div>
        </div>
      </ContentSection>

      {/* ── Photo tips ────────────────────────────────────────────────────────── */}
      <ContentSection id="photo-tips" title={t(SECTION_TITLE["photo-tips"])}>
        <p className={PROSE}>{t("guide.tips.intro")}</p>
        <PhotoTipsList className="mt-6 grid max-w-[42rem] gap-3 border-l border-line pl-4 text-[0.9375rem] text-muted" />
      </ContentSection>

      {extra}

      <ContentSection id="try" title={t("guide.cta.title")}>
        <Link href="/" className={BUTTON_PRIMARY}>
          {t("results.empty.action")}
        </Link>
      </ContentSection>
    </ContentPage>
  );
}
