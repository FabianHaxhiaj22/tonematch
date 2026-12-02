import { describe, expect, it } from "vitest";
import { METAL_STOPS } from "@/components/brand/metals";
import metalsJson from "@/data/metals.json";
import { photoUndertoneScore, undertoneLabel } from "@/lib/analysis/undertone";
import { inSrgbGamut, labToSrgb } from "@/lib/color";
import {
  CAPTION_MAX_METALS,
  DEPTH_SLIDER,
  INITIAL_CHIP,
  joinNames,
  rankingsByUndertone,
  readTone,
  TABLE_METALS,
  TONE_CHIPS,
  toneCaption,
  toneFromSliders,
  toneHex,
  toneLab,
  UNDERTONE_SLIDER,
} from "@/lib/landing";
import { loadRecommendData, recommend } from "@/lib/recommend";

const data = loadRecommendData();
const rankings = rankingsByUndertone(data);
const BUCKETS = ["cool", "neutral-cool", "neutral", "neutral-warm", "warm"] as const;
const chipReadings = TONE_CHIPS.map((c) => readTone(toneLab(c.depth, c.undertone), rankings));

describe("toneLab / toneFromSliders", () => {
  it("gets lighter → deeper along the depth axis and warmer along the undertone axis", () => {
    expect(toneLab(0, 0).L).toBeGreaterThan(toneLab(1, 0).L);
    const hue = (u: number) => {
      const { a, b } = toneLab(0.5, u);
      return Math.atan2(b, a);
    };
    expect(hue(1)).toBeGreaterThan(hue(0));
    expect(hue(0)).toBeGreaterThan(hue(-1));
  });

  it("clamps out-of-range inputs", () => {
    expect(toneLab(-1, -5)).toEqual(toneLab(0, -1));
    expect(toneLab(2, 5)).toEqual(toneLab(1, 1));
  });

  it("maps the slider ends onto the model's ends", () => {
    expect(toneFromSliders(DEPTH_SLIDER.min, UNDERTONE_SLIDER.min)).toEqual(toneLab(0, -1));
    expect(toneFromSliders(DEPTH_SLIDER.max, UNDERTONE_SLIDER.max)).toEqual(toneLab(1, 1));
    expect(toneFromSliders(50, 0)).toEqual(toneLab(0.5, 0));
  });

  it("stays inside the sRGB gamut at every slider position", () => {
    for (let d = DEPTH_SLIDER.min; d <= DEPTH_SLIDER.max; d += 5) {
      for (let u = UNDERTONE_SLIDER.min; u <= UNDERTONE_SLIDER.max; u += 10) {
        expect(inSrgbGamut(labToSrgb(toneFromSliders(d, u))), `${d}, ${u}`).toBe(true);
      }
    }
  });

  it("gives a hex display colour", () => {
    expect(toneHex(toneLab(0.5, 0))).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe("the demos span every reading", () => {
  it("the depth slider reaches all six depth labels", () => {
    const seen = new Set<string>();
    for (let d = DEPTH_SLIDER.min; d <= DEPTH_SLIDER.max; d++) {
      seen.add(readTone(toneFromSliders(d, 0), rankings).depth);
    }
    expect(seen.size).toBe(6);
  });

  it("the undertone slider reaches all five buckets", () => {
    const seen = new Set<string>();
    for (let u = UNDERTONE_SLIDER.min; u <= UNDERTONE_SLIDER.max; u++) {
      seen.add(readTone(toneFromSliders(DEPTH_SLIDER.initial, u), rankings).undertone);
    }
    expect([...seen].sort()).toEqual([...BUCKETS].sort());
  });

  it("the eight chips cover all five undertone buckets and go from lighter to deeper", () => {
    expect(TONE_CHIPS).toHaveLength(8);
    expect(new Set(chipReadings.map((r) => r.undertone)).size).toBe(5);
    const msts = chipReadings.map((r) => r.mstApprox);
    expect([...msts].sort((a, b) => a - b)).toEqual(msts);
    expect(TONE_CHIPS[INITIAL_CHIP]).toBeDefined();
  });

  it("each chip reads as its intended bucket", () => {
    expect(chipReadings.map((r) => r.undertone)).toEqual([
      "cool",
      "warm",
      "neutral-cool",
      "warm",
      "neutral",
      "warm",
      "cool",
      "neutral-warm",
    ]);
  });

  it("reads the undertone with the calibrated cap (documented as an illustration)", () => {
    const lab = toneLab(0.4, 0.3);
    const r = readTone(lab, rankings);
    expect(r.score).toBeCloseTo(photoUndertoneScore(lab, { calibrated: true }));
    expect(r.undertone).toBe(undertoneLabel(r.score));
  });
});

describe("rankingsByUndertone", () => {
  it("matches the engine for every bucket and every depth", () => {
    const depths = [
      ["very-light", 1],
      ["medium", 5],
      ["very-deep", 10],
    ] as const;
    for (const undertone of BUCKETS) {
      for (const [depth, mstApprox] of depths) {
        const rec = recommend({ undertone, depth, mstApprox, confidence: 1, notes: [] }, data);
        expect(rankings[undertone], `${undertone} ${depth}`).toEqual(rec.metals);
      }
    }
  });

  it("warm puts gold first, cool puts the white metals first", () => {
    expect(rankings.warm[0]!.id).toBe("yellow-gold");
    expect(rankings.cool[0]!.id).toBe("silver");
  });
});

describe("toneCaption", () => {
  it("names the best metals, at most CAPTION_MAX_METALS, in engine order", () => {
    const warm = toneCaption({ undertone: "warm", depth: "medium", metals: rankings.warm });
    expect(warm).toEqual({
      key: "tone.sentence.many",
      undertone: "warm",
      depth: "medium",
      metals: ["yellow-gold", "rose-gold"],
    });
    for (const b of BUCKETS) {
      const c = toneCaption({ undertone: b, depth: "tan", metals: rankings[b] });
      if (c.key !== "tone.sentence.balanced") {
        expect(c.metals.length).toBeGreaterThan(0);
        expect(c.metals.length).toBeLessThanOrEqual(CAPTION_MAX_METALS);
        for (const id of c.metals) expect(rankings[b].find((m) => m.id === id)?.tier).toBe("best");
      }
    }
  });

  it("says both families work for a neutral reading instead of listing them all", () => {
    expect(toneCaption({ undertone: "neutral", depth: "deep", metals: rankings.neutral })).toEqual({
      key: "tone.sentence.balanced",
      undertone: "neutral",
      depth: "deep",
    });
  });

  it("uses the singular sentence for a single best metal", () => {
    const c = toneCaption({
      undertone: "warm",
      depth: "light",
      metals: [
        { id: "yellow-gold", tier: "best", reasonKey: "x" },
        { id: "rose-gold", tier: "good", reasonKey: "x" },
      ],
    });
    expect(c.key).toBe("tone.sentence.one");
  });
});

describe("joinNames", () => {
  it.each([
    [[], ""],
    [["a"], "a"],
    [["a", "b"], "a & b"],
    [["a", "b", "c"], "a, b & c"],
  ])("%j → %s", (names, out) => {
    expect(joinNames(names, " & ")).toBe(out);
  });
});

describe("metal illustration gradients", () => {
  it("every data metal has one, and the light table's rings are data metals", () => {
    const ids = metalsJson.metals.map((m) => m.id);
    for (const id of ids) expect(METAL_STOPS[id], id).toBeDefined();
    for (const id of TABLE_METALS) expect(ids).toContain(id);
  });
});
