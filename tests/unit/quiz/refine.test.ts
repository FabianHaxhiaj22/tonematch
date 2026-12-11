import { describe, expect, it } from "vitest";
import { HUE_NEUTRAL_CENTRE_DEG } from "@/lib/analysis/config";
import type { PhotoSummary } from "@/lib/analysis/score";
import {
  QUIZ_ANSWERS,
  QUIZ_QUESTIONS,
  type QuizAnswer,
  type QuizAnswers,
} from "@/lib/analysis/undertone";
import { hexToRgb, hueAngle, inSrgbGamut, labToSrgb, type Lab } from "@/lib/color";
import { answerArt, artSkin, castLab, FALLBACK_SKIN_LAB, labHex, readingNow } from "@/lib/quiz";
import { CAST_SHIFT, FABRIC_COLOURS, VEIN_COLOURS } from "@/lib/quiz/config";
import { loadRecommendData } from "@/lib/recommend";
import { buildResultsView } from "@/lib/results";
import { COOL_SKIN, EVIDENCE, NEUTRAL_SKIN, WARM_SKIN } from "../results/fixtures";

const SKIN: Lab = { L: 58, a: 14, b: 20 };
const HEX = /^#[0-9a-f]{6}$/;

describe("refine answer art", () => {
  it("draws the sampled skin, or the illustrative fallback without a photo", () => {
    expect(artSkin(SKIN)).toBe(SKIN);
    expect(artSkin(null)).toBe(FALLBACK_SKIN_LAB);
  });

  it("the fallback skin leans neither warm nor cool and is inside sRGB", () => {
    expect(Math.abs(hueAngle(FALLBACK_SKIN_LAB) - HUE_NEUTRAL_CENTRE_DEG)).toBeLessThan(2);
    expect(inSrgbGamut(labToSrgb(FALLBACK_SKIN_LAB))).toBe(true);
  });

  it("'Not sure' always gets the same neutral mark, with no colour", () => {
    for (const q of QUIZ_QUESTIONS)
      expect(answerArt(q, "unsure", SKIN)).toEqual({ kind: "unsure" });
  });

  it("every other card draws the user's skin as a hex colour", () => {
    for (const q of QUIZ_QUESTIONS) {
      for (const a of QUIZ_ANSWERS.filter(
        (x): x is Exclude<QuizAnswer, "unsure"> => x !== "unsure",
      )) {
        const art = answerArt(q, a, SKIN);
        expect(art.kind).not.toBe("unsure");
        if (art.kind !== "unsure") expect(art.skin).toBe(labHex(SKIN));
      }
    }
  });

  it("veins use the configured colours per answer", () => {
    expect(answerArt("veins", "cool", SKIN)).toMatchObject({ veins: VEIN_COLOURS.cool });
    expect(answerArt("veins", "warm", SKIN)).toMatchObject({ veins: VEIN_COLOURS.warm });
    expect(answerArt("veins", "neutral", SKIN)).toMatchObject({ veins: VEIN_COLOURS.neutral });
  });

  it("the daylight casts shift the skin redder (cool), yellower (warm) or only lighter", () => {
    const cool = castLab(SKIN, "cool");
    const warm = castLab(SKIN, "warm");
    const neutral = castLab(SKIN, "neutral");
    expect(cool.a - SKIN.a).toBe(CAST_SHIFT.cool.da);
    expect(cool.b).toBeLessThan(SKIN.b);
    expect(warm.b).toBeGreaterThan(SKIN.b);
    expect(neutral).toEqual({ L: SKIN.L + CAST_SHIFT.neutral.dL, a: SKIN.a, b: SKIN.b });
    // As hues: rosy reads cooler (lower hue angle) and golden warmer than the plain skin.
    expect(hueAngle(cool)).toBeLessThan(hueAngle(SKIN));
    expect(hueAngle(warm)).toBeGreaterThan(hueAngle(SKIN));
    const art = answerArt("daylight", "warm", SKIN);
    expect(art).toEqual({ kind: "cast", skin: labHex(SKIN), tinted: labHex(warm) });
  });

  it("metal and fabric cards show the answer's metal or fabric, both for 'both'", () => {
    expect(answerArt("metal", "cool", SKIN)).toMatchObject({ metals: ["silver"] });
    expect(answerArt("metal", "warm", SKIN)).toMatchObject({ metals: ["gold"] });
    expect(answerArt("metal", "neutral", SKIN)).toMatchObject({ metals: ["gold", "silver"] });
    expect(answerArt("white", "cool", SKIN)).toMatchObject({ fabrics: [FABRIC_COLOURS.white] });
    expect(answerArt("white", "warm", SKIN)).toMatchObject({ fabrics: [FABRIC_COLOURS.cream] });
    expect(answerArt("white", "neutral", SKIN)).toMatchObject({
      fabrics: [FABRIC_COLOURS.white, FABRIC_COLOURS.cream],
    });
  });

  it("every colour is a valid hex, also for extreme skin (clamped into sRGB)", () => {
    for (const lab of [
      SKIN,
      { L: 98, a: 0, b: 2 },
      { L: 12, a: 6, b: 8 },
      { L: 50, a: 60, b: 70 },
    ]) {
      for (const q of QUIZ_QUESTIONS) {
        for (const a of QUIZ_ANSWERS) {
          const art = answerArt(q, a, lab);
          for (const v of Object.values(art).flat()) {
            if (typeof v === "string" && v.startsWith("#")) {
              expect(v).toMatch(HEX);
              expect(() => hexToRgb(v)).not.toThrow();
            }
          }
        }
      }
    }
  });
});

/** Every combination of the four questions: each cool, warm, neutral, unsure or unanswered. */
function everyQuiz(): QuizAnswers[] {
  const choices: (QuizAnswer | undefined)[] = [...QUIZ_ANSWERS, undefined];
  let out: QuizAnswers[] = [{}];
  for (const q of QUIZ_QUESTIONS) {
    out = out.flatMap((prev) => choices.map((c) => (c === undefined ? prev : { ...prev, [q]: c })));
  }
  return out;
}

describe("Reading now", () => {
  const DATA = loadRecommendData();
  const CALIBRATED: PhotoSummary = {
    skin: WARM_SKIN.skin,
    evidence: { ...EVIDENCE, calibrated: true },
  };

  it("agrees with the results page for every quiz on several photos (label, uncertain, %)", () => {
    const quizzes = everyQuiz();
    expect(quizzes).toHaveLength(625);
    let uncertain = 0;
    for (const summary of [WARM_SKIN, COOL_SKIN, NEUTRAL_SKIN, CALIBRATED]) {
      for (const answers of quizzes) {
        const view = buildResultsView(summary, answers, DATA);
        const now = readingNow(summary, answers);
        expect(now).toEqual({
          label: view.undertone,
          uncertain: view.uncertain,
          percent: view.confidencePercent,
        });
        if (now.uncertain) uncertain += 1;
      }
    }
    // Both cases occur, so the agreement covers "Both can work" as well as a named undertone.
    expect(uncertain).toBeGreaterThan(0);
    expect(uncertain).toBeLessThan(4 * 625);
  });

  it("changes as answers come in", () => {
    const none = readingNow(WARM_SKIN, {});
    const warm = readingNow(WARM_SKIN, {
      veins: "warm",
      daylight: "warm",
      metal: "warm",
      white: "warm",
    });
    expect(warm.percent).toBeGreaterThan(none.percent);
  });
});
