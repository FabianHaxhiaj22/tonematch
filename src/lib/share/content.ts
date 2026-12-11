/**
 * What the share card says, from the results view and a translator: strings and colours only.
 * Pure. Nothing here can carry the photo: the view holds numbers, ids and message keys, and the
 * card shows the sampled skin colour (marked approximate), never an image. The MST value is left
 * out (owners, M6c plan), so the card needs no CC BY credit.
 */
import type { ResultsView } from "@/lib/results/viewModel";
import { CARD_MAX_GEMS, CARD_MAX_METALS } from "./config";

/** A translator such as `useT()`'s `t`, taking message keys as plain strings. */
export type Translate = (key: string, values?: Record<string, string | number>) => string;

export type CardMetal = { name: string; swatch: readonly string[] };
export type CardGem = { name: string; color: string };

export type CardContent = {
  brand: string;
  eyebrow: string;
  /** The undertone in plain words ("Warm undertone"), or "Both can work" when uncertain. */
  title: string;
  /**
   * The skin in plain words ("Medium skin"), or, when uncertain, the undertone reading with it
   * as on the results page ("Undertone reading: Neutral, leaning cool · Medium skin").
   */
  subtitle: string;
  uncertain: boolean;
  skinHex: string;
  skinLabel: string;
  skinApprox: string;
  metalsTitle: string;
  metals: CardMetal[];
  gemsTitle: string;
  gems: CardGem[];
  confidenceLabel: string;
  confidenceValue: string;
  /** 0–1, for the bar. */
  confidence: number;
  disclaimer: string;
};

/**
 * The card's content: up to CARD_MAX_METALS "best" metals and CARD_MAX_GEMS gemstones. The tone
 * uses the plain wording (M7.5, D-043: tone.undertone.*, tone.depth.*), undertone on top and the
 * skin below; the uncertain reading keeps the short undertone label, like the results page.
 */
export function cardContent(view: ResultsView, t: Translate): CardContent {
  const depth = t(`tone.depth.${view.depth}`);
  const reading = t("results.reading", { undertone: t(`undertone.${view.undertone}`) });
  const best = view.metalTiers.find((tier) => tier.tier === "best")?.metals ?? [];
  return {
    brand: t("common.brand"),
    eyebrow: t("share.card.eyebrow"),
    title: view.uncertain ? t("results.uncertainTitle") : t(`tone.undertone.${view.undertone}`),
    subtitle: view.uncertain ? `${reading} · ${depth}` : depth,
    uncertain: view.uncertain,
    skinHex: view.skinHex,
    skinLabel: t("results.skin.label"),
    skinApprox: t("share.card.approx"),
    metalsTitle: t("recommend.tiers.best"),
    metals: best.slice(0, CARD_MAX_METALS).map((m) => ({ name: t(m.nameKey), swatch: m.swatch })),
    gemsTitle: t("results.gemstones.title"),
    gems: view.gemstones
      .slice(0, CARD_MAX_GEMS)
      .map((g) => ({ name: t(g.nameKey), color: g.swatch })),
    confidenceLabel: t("results.confidence.label"),
    confidenceValue: t("results.confidence.value", { value: view.confidencePercent }),
    confidence: view.confidencePercent / 100,
    disclaimer: t("share.card.disclaimer"),
  };
}

/** A one-line description of the card for the preview's alt text and the share sheet. */
export function cardSummary(content: CardContent): string {
  return `${content.title} · ${content.subtitle} · ${content.confidenceLabel} ${content.confidenceValue}`;
}
