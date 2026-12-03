import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en.json";
import sq from "@/i18n/messages/sq.json";
import { flattenMessages, type Locale } from "@/i18n/messages";
import { loadRecommendData } from "@/lib/recommend";
import { buildResultsView } from "@/lib/results";
import {
  CARD_PALETTE,
  CARD_SIZE_IDS,
  CARD_SIZES,
  cardContent,
  cardSummary,
  layoutCard,
  type Box,
  type CardContent,
  type CardLayout,
  type CardSize,
  type Translate,
} from "@/lib/share";
import { CARD_LAYOUTS, CARD_MAX_GEMS, CARD_MAX_METALS } from "@/lib/share/config";
import { COOL_SKIN, NEUTRAL_SKIN, SPLIT, WARM_SKIN, all } from "../results/fixtures";
import { conservativeMeasure } from "./measure";

const DATA = loadRecommendData();
const MESSAGES = { en: flattenMessages(en), sq: flattenMessages(sq) };

/** A translator over the real message files, for keys given as plain strings. */
const tr =
  (locale: Locale): Translate =>
  (key, values) => {
    const s = MESSAGES[locale][key];
    if (s === undefined) throw new Error(`missing ${key}`);
    return values ? s.replace(/\{(\w+)\}/g, (m, n: string) => String(values[n] ?? m)) : s;
  };

const longest = (texts: string[]) => [...texts].sort((a, b) => b.length - a.length);

const UNDERTONES = ["cool", "neutral-cool", "neutral", "neutral-warm", "warm"] as const;
const DEPTHS = ["very-light", "light", "medium", "tan", "deep", "very-deep"] as const;

/** The longest undertone and depth ids in a language, by the plain phrases the card shows. */
function longestTone(locale: Locale) {
  const t = tr(locale);
  const byLength = <T extends string>(ids: readonly T[], key: (id: T) => string) =>
    [...ids].sort((a, b) => t(key(b)).length - t(key(a)).length)[0]!;
  return {
    undertone: byLength(UNDERTONES, (u) => `tone.undertone.${u}`),
    depth: byLength(DEPTHS, (d) => `tone.depth.${d}`),
  };
}

/**
 * The card's content for one undertone and depth, with the longest metal and gemstone names from
 * the data and 100% confidence. Title and subtitle are built as `cardContent` builds them.
 */
function toneContent(
  locale: Locale,
  undertoneId: string,
  depthId: string,
  uncertain: boolean,
): CardContent {
  const t = tr(locale);
  const depth = t(`tone.depth.${depthId}`);
  const reading = t("results.reading", { undertone: t(`undertone.${undertoneId}`) });
  const metals = longest(DATA.metals.map((m) => t(m.nameKey))).slice(0, CARD_MAX_METALS);
  const gems = longest(DATA.gemstones.map((g) => t(g.nameKey))).slice(0, CARD_MAX_GEMS);
  return {
    brand: t("common.brand"),
    eyebrow: t("share.card.eyebrow"),
    title: uncertain ? t("results.uncertainTitle") : t(`tone.undertone.${undertoneId}`),
    subtitle: uncertain ? `${reading} · ${depth}` : depth,
    uncertain,
    skinHex: "#c99a7a",
    skinLabel: t("results.skin.label"),
    skinApprox: t("share.card.approx"),
    metalsTitle: t("recommend.tiers.best"),
    metals: metals.map((name) => ({ name, swatch: ["#d4af37", "#e8e8e8", "#b76e79"] })),
    gemsTitle: t("results.gemstones.title"),
    gems: gems.map((name) => ({ name, color: "#3a5fcd" })),
    confidenceLabel: t("results.confidence.label"),
    confidenceValue: t("results.confidence.value", { value: 100 }),
    confidence: 1,
    disclaimer: t("share.card.disclaimer"),
  };
}

/** The longest strings each slot can hold in a language. */
function longestContent(locale: Locale, uncertain: boolean): CardContent {
  const { undertone, depth } = longestTone(locale);
  return toneContent(locale, undertone, depth, uncertain);
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Every box inside the canvas, at least half the margin from each edge. */
function expectInside(layout: CardLayout) {
  const inset = CARD_LAYOUTS[layout.size].margin / 2;
  for (const op of layout.ops) {
    const { x, y, w, h } = op.box;
    const where = `${op.group} (${op.kind})`;
    expect(x, where).toBeGreaterThanOrEqual(inset);
    expect(y, where).toBeGreaterThanOrEqual(inset);
    expect(x + w, where).toBeLessThanOrEqual(layout.width - inset);
    expect(y + h, where).toBeLessThanOrEqual(layout.height - inset);
  }
}

/** No two operations of different groups overlap (a swatch pair, the logo rings share a group). */
function expectNoOverlap(layout: CardLayout) {
  const ops = layout.ops;
  for (let i = 0; i < ops.length; i++) {
    for (let j = i + 1; j < ops.length; j++) {
      const [a, b] = [ops[i]!, ops[j]!];
      if (a.group === b.group) continue;
      expect(overlaps(a.box, b.box), `${a.group} overlaps ${b.group}`).toBe(false);
    }
  }
}

const texts = (layout: CardLayout) =>
  layout.ops.flatMap((op) => (op.kind === "text" ? [op.text] : []));

const CASES: { name: string; content: (l: Locale) => CardContent }[] = [
  { name: "longest confident strings", content: (l) => longestContent(l, false) },
  { name: "longest uncertain strings", content: (l) => longestContent(l, true) },
  {
    name: "a confident warm result",
    content: (l) => cardContent(buildResultsView(WARM_SKIN, all("warm"), DATA), tr(l)),
  },
  {
    name: "a cool result",
    content: (l) => cardContent(buildResultsView(COOL_SKIN, all("cool"), DATA), tr(l)),
  },
  {
    name: "an uncertain result",
    content: (l) => cardContent(buildResultsView(NEUTRAL_SKIN, SPLIT, DATA), tr(l)),
  },
];

describe.each(CARD_SIZE_IDS)("layoutCard: %s", (size: CardSize) => {
  describe.each(["en", "sq"] as const)("%s", (locale) => {
    it.each(CASES)("$name fits inside the card without overlaps or cut text", ({ content }) => {
      const layout = layoutCard(size, content(locale), conservativeMeasure);
      expect(layout.width).toBe(CARD_SIZES[size].width);
      expect(layout.height).toBe(CARD_SIZES[size].height);
      expect(layout.truncated).toBe(false);
      expect(texts(layout).some((t) => t.includes("…"))).toBe(false);
      expectInside(layout);
      expectNoOverlap(layout);
    });
  });

  describe.each(["en", "sq"] as const)("%s, every undertone × depth pair", (locale) => {
    const pairs = UNDERTONES.flatMap((u) => DEPTHS.map((d) => [u, d] as const));
    it.each([false, true])(
      "uncertain %s: all 30 pairs fit without overlaps or cut text",
      (uncertain) => {
        expect(pairs).toHaveLength(30);
        for (const [u, d] of pairs) {
          const layout = layoutCard(
            size,
            toneContent(locale, u, d, uncertain),
            conservativeMeasure,
          );
          expect(layout.truncated, `${u} · ${d}`).toBe(false);
          expect(
            texts(layout).some((t) => t.includes("…")),
            `${u} · ${d}`,
          ).toBe(false);
          expectInside(layout);
          expectNoOverlap(layout);
        }
      },
    );
  });

  it("draws the logo, title, skin swatch, metals, gemstones, confidence bar and disclaimer", () => {
    const content = cardContent(buildResultsView(WARM_SKIN, all("warm"), DATA), tr("en"));
    const layout = layoutCard(size, content, conservativeMeasure);
    const all_ = texts(layout).join(" | ");
    expect(all_).toContain("ToneMatch");
    expect(all_).toContain("YOUR RESULT");
    // Title and subtitle may wrap: their lines, joined, are the whole phrases.
    const lines = (group: string) =>
      layout.ops.flatMap((op) => (op.kind === "text" && op.group === group ? [op.text] : []));
    expect(lines("title").join(" ")).toBe(content.title);
    expect(lines("subtitle").join(" ")).toBe(content.subtitle);
    expect(all_).toContain("Colours are approximate.");
    expect(all_).toContain("Style guidance based on colour analysis, not a measurement.");
    expect(all_).toContain(content.confidenceValue);
    // Skin swatch, plus the skin half of each metal pair, in the sampled colour.
    const skinCircles = layout.ops.filter(
      (op) => op.kind === "circle" && op.fill?.[0] === content.skinHex,
    );
    expect(skinCircles).toHaveLength(1 + content.metals.length);
    const metalCircles = layout.ops.filter((op) => op.kind === "circle" && op.sheen);
    expect(metalCircles.map((op) => op.kind === "circle" && op.fill)).toEqual(
      content.metals.map((m) => m.swatch),
    );
    const gems = layout.ops.filter((op) => op.kind === "octagon");
    expect(gems.map((op) => op.kind === "octagon" && op.fill)).toEqual(
      content.gems.map((g) => g.color),
    );
    const bar = layout.ops.find((op) => op.kind === "bar");
    expect(bar?.kind === "bar" && bar.fraction).toBe(content.confidence);
    expect(layout.ops.filter((op) => op.kind === "rule").length).toBeGreaterThan(0);
    expect(layout.background).toBe(CARD_PALETTE.bg);
  });
});

describe("cardContent", () => {
  it("takes up to 3 best metals and 6 gemstones, the confidence and no MST value", () => {
    const view = buildResultsView(WARM_SKIN, all("warm"), DATA);
    const content = cardContent(view, tr("en"));
    expect(content.title).toBe("Warm undertone");
    expect(content.metals.length).toBeLessThanOrEqual(CARD_MAX_METALS);
    expect(content.metals.map((m) => m.name)).toEqual(["Yellow gold", "Rose gold"]);
    expect(content.gems.length).toBe(Math.min(CARD_MAX_GEMS, view.gemstones.length));
    expect(content.confidence).toBe(view.confidencePercent / 100);
    expect(content.confidenceValue).toBe(`${view.confidencePercent}%`);
    expect(JSON.stringify(content)).not.toMatch(/MST|Monk/);
    expect(cardSummary(content)).toBe(
      `Warm undertone · ${content.subtitle} · Confidence ${view.confidencePercent}%`,
    );
  });

  it("leads with 'Both can work' and the reading when uncertain", () => {
    const view = buildResultsView(NEUTRAL_SKIN, SPLIT, DATA);
    expect(view.uncertain).toBe(true);
    const content = cardContent(view, tr("en"));
    expect(content.title).toBe("Both can work");
    // As on the results page: the short undertone label, then the skin in plain words.
    expect(content.subtitle).toBe(
      `Undertone reading: ${tr("en")(`undertone.${view.undertone}`)} · ${tr("en")(`tone.depth.${view.depth}`)}`,
    );
    expect(content.subtitle).toMatch(/ skin$/);
    expect(content.uncertain).toBe(true);
  });

  it("is in Albanian when the page is", () => {
    const content = cardContent(buildResultsView(WARM_SKIN, all("warm"), DATA), tr("sq"));
    expect(content.eyebrow).toBe("Rezultati yt");
    expect(content.title).toBe("Nënton i ngrohtë");
    expect(content.subtitle).toMatch(/^Lëkurë /);
    expect(content.confidenceLabel).toBe("Besueshmëria");
  });

  it("copes with a view without best metals", () => {
    const view = buildResultsView(WARM_SKIN, all("warm"), DATA);
    const content = cardContent({ ...view, metalTiers: [] }, tr("en"));
    expect(content.metals).toEqual([]);
  });
});

describe("layoutCard: text that can't fit", () => {
  it("shrinks, then cuts with an ellipsis, and still stays inside the card", () => {
    const content = {
      ...longestContent("en", false),
      title: "Supercalifragilisticexpialidocious ".repeat(6).trim(),
      disclaimer: "word ".repeat(200).trim(),
    };
    for (const size of CARD_SIZE_IDS) {
      const layout = layoutCard(size, content, conservativeMeasure);
      expect(layout.truncated).toBe(true);
      expect(texts(layout).some((t) => t.endsWith("…"))).toBe(true);
      expectInside(layout);
    }
  });
});
