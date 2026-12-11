import { describe, expect, it } from "vitest";
import { translator } from "@/i18n/messages";
import { bestLine } from "@/i18n/toneSentence";
import { OVERALL_MAX_UNCALIBRATED } from "@/lib/analysis/config";
import { undertoneLabel } from "@/lib/analysis/undertone";
import { loadRecommendData } from "@/lib/recommend";
import {
  BEST_LINE_MAX,
  BUCKET_CENTRE,
  buildResultsView,
  buildViewFromInput,
  DIAL_SWEEP_DEG,
  dialAngle,
  dialPoint,
} from "@/lib/results";
import { COOL_SKIN, NEUTRAL_SKIN, SPLIT, WARM_SKIN, all } from "./fixtures";

const DATA = loadRecommendData();

describe("the undertone dial", () => {
  it("maps −1…+1 onto the half circle and clamps beyond it", () => {
    expect(dialAngle(-1)).toBe(-DIAL_SWEEP_DEG);
    expect(dialAngle(0)).toBe(0);
    expect(dialAngle(1)).toBe(DIAL_SWEEP_DEG);
    expect(dialAngle(3)).toBe(DIAL_SWEEP_DEG);
    expect(dialAngle(-3)).toBe(-DIAL_SWEEP_DEG);
  });

  it("puts cool on the left, neutral on top and warm on the right", () => {
    const c = { x: 100, y: 100 };
    const cool = dialPoint(-1, c.x, c.y, 50);
    const top = dialPoint(0, c.x, c.y, 50);
    const warm = dialPoint(1, c.x, c.y, 50);
    expect(cool.x).toBeCloseTo(50);
    expect(cool.y).toBeCloseTo(100);
    expect(top).toEqual({ x: 100, y: 50 });
    expect(warm.x).toBeCloseTo(150);
  });

  it("each bucket's centre falls in that bucket", () => {
    for (const [label, centre] of Object.entries(BUCKET_CENTRE)) {
      expect(undertoneLabel(centre)).toBe(label);
    }
  });
});

describe("the results view model (M7.5 additions)", () => {
  it("a live result's dial points at its fused score, inside its bucket", () => {
    const view = buildResultsView(WARM_SKIN, all("warm"), DATA);
    expect(undertoneLabel(view.undertoneScore)).toBe(view.undertone);
    expect(view.undertoneScore).not.toBe(BUCKET_CENTRE[view.undertone]);
  });

  it("without a score (a saved result) it points at the bucket's centre", () => {
    const view = buildViewFromInput(
      { undertone: "warm", depth: "medium", mstApprox: 5, confidence: 0.8, notes: [] },
      WARM_SKIN.skin,
      DATA,
    );
    expect(view.undertoneScore).toBe(BUCKET_CENTRE.warm);
  });

  it("names the best metals under the heading, at most BEST_LINE_MAX", () => {
    const warm = buildResultsView(WARM_SKIN, all("warm"), DATA);
    expect(warm.bestMetals).toEqual(["yellow-gold", "rose-gold"]);
    const cool = buildResultsView(COOL_SKIN, all("cool"), DATA);
    expect(cool.bestMetals.length).toBeLessThanOrEqual(BEST_LINE_MAX);
    expect(cool.bestMetals[0]).toBe("silver");
  });

  it("names no metals when uncertain or neutral (both families work)", () => {
    expect(buildResultsView(COOL_SKIN, SPLIT, DATA).bestMetals).toEqual([]);
    const neutral = buildResultsView(NEUTRAL_SKIN, all("neutral"), DATA);
    if (neutral.undertone === "neutral") expect(neutral.bestMetals).toEqual([]);
  });

  it("reports the uncalibrated cap as a percentage", () => {
    expect(buildResultsView(WARM_SKIN, all("warm"), DATA).capPercent).toBe(
      Math.round(OVERALL_MAX_UNCALIBRATED * 100),
    );
  });
});

describe("bestLine", () => {
  const en = translator("en");
  const sq = translator("sq");

  it("starts with a capital and uses the language's 'and'", () => {
    expect(bestLine(en, "en", ["yellow-gold", "rose-gold"])).toBe(
      "Yellow gold & rose gold suit you best",
    );
    expect(bestLine(sq, "sq", ["yellow-gold", "rose-gold"])).toBe(
      "Ar i verdhë dhe ar rozë të rrinë më mirë",
    );
    expect(bestLine(en, "en", ["silver"])).toBe("Silver suits you best");
    expect(bestLine(sq, "sq", ["silver"])).toBe("Argjend të rri më mirë");
  });

  it("says both families work when no metal is named", () => {
    expect(bestLine(en, "en", [])).toMatch(/^Gold and silver tones both suit you/);
    expect(bestLine(sq, "sq", [])).toMatch(/^Të rrinë mirë si tonet e arit/);
  });
});
