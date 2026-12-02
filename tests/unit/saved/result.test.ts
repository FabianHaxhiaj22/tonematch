import { describe, expect, it } from "vitest";
import type { PhotoSummary } from "@/lib/analysis/score";
import {
  QUIZ_ANSWERS,
  QUIZ_QUESTIONS,
  undertoneLabel,
  type QuizAnswers,
} from "@/lib/analysis/undertone";
import { loadRecommendData } from "@/lib/recommend";
import { BUCKET_CENTRE, buildResultsView, resultInput } from "@/lib/results";
import {
  buildSavedView,
  findSaved,
  listSaved,
  saveResult,
  savedInput,
  SAVED_STORAGE_KEY,
  toSavedContent,
} from "@/lib/saved";
import { COOL_SKIN, EVIDENCE, NEUTRAL_SKIN, WARM_SKIN } from "../results/fixtures";
import { MemoryStorage, dateFor, idFor } from "./helpers";

const DATA = loadRecommendData();

/** Every quiz combination: each question cool / warm / neutral / unsure or unanswered (5⁴). */
function allAnswerSets(): QuizAnswers[] {
  let sets: QuizAnswers[] = [{}];
  for (const q of QUIZ_QUESTIONS) {
    sets = sets.flatMap((s) => [s, ...QUIZ_ANSWERS.map((a) => ({ ...s, [q]: a }))]);
  }
  return sets;
}

const SUMMARIES: [string, PhotoSummary][] = [
  ["warm", WARM_SKIN],
  ["cool", COOL_SKIN],
  ["neutral", NEUTRAL_SKIN],
  // Deep skin, a weaker photo (cheeks disagree, a warning accepted) and calibrated light skin.
  [
    "deep, weak photo",
    {
      skin: { L: 34.27, a: 13.9, b: 18.123456789 },
      evidence: {
        ...EVIDENCE,
        cheekChromatic: 7,
        cheekRedness: true,
        overriddenIssues: [{ code: "BLURRY", severity: "warning" }],
      },
    },
  ],
  [
    "light, calibrated",
    { skin: { L: 71.4, a: 9.2, b: 16.6 }, evidence: { ...EVIDENCE, calibrated: true } },
  ],
];

describe("a saved result opened again shows the same view as the live one", () => {
  const sets = allAnswerSets();

  it("covers 625 quiz combinations", () => {
    expect(sets).toHaveLength(5 ** 4);
  });

  it.each(SUMMARIES)("%s photo: every quiz combination, through storage", (_name, summary) => {
    let uncertain = 0;
    for (const [i, answers] of sets.entries()) {
      const live = buildResultsView(summary, answers, DATA);
      const storage = new MemoryStorage();
      const content = toSavedContent(resultInput(summary, answers), summary.skin, answers);
      const saved = saveResult(storage, content, { id: idFor(i + 1), savedAt: dateFor(1) });
      expect(saved.ok, JSON.stringify(answers)).toBe(true);
      // Read back from the stored JSON text, as /my-results does.
      const entry = findSaved(storage, idFor(i + 1))!;
      // Everything matches except the dial: a saved result keeps only the undertone label, so its
      // dial points at the middle of that bucket instead of the exact fused score (M7.5).
      const { undertoneScore: savedScore, ...savedRest } = buildSavedView(entry, DATA);
      const { undertoneScore: liveScore, ...liveRest } = live;
      expect(savedRest, JSON.stringify(answers)).toEqual(liveRest);
      expect(savedScore).toBe(BUCKET_CENTRE[live.undertone]);
      expect(undertoneLabel(liveScore)).toBe(live.undertone);
      if (live.uncertain) uncertain++;
    }
    // Both outcomes occur, so both paths of the view are covered.
    if (summary !== WARM_SKIN) expect(uncertain).toBeGreaterThan(0);
  });
});

describe("toSavedContent / savedInput", () => {
  it("copies only the listed fields, and only answered questions", () => {
    const answers: QuizAnswers = { veins: "warm", metal: "unsure" };
    const input = resultInput(WARM_SKIN, answers);
    const skin = { ...WARM_SKIN.skin, extra: "not stored" } as typeof WARM_SKIN.skin;
    const content = toSavedContent(input, skin, { ...answers, daylight: undefined });
    expect(content).toEqual({
      undertone: input.undertone,
      depth: input.depth,
      mstApprox: input.mstApprox,
      confidence: input.confidence,
      skin: WARM_SKIN.skin,
      answers: { veins: "warm", metal: "unsure" },
      notes: [...input.notes],
    });
    expect(Object.keys(content.answers)).toEqual(["veins", "metal"]);
    expect(savedInput(content)).toEqual(input);
  });

  it("stores nothing but numbers, labels and codes", () => {
    const storage = new MemoryStorage();
    const content = toSavedContent(resultInput(COOL_SKIN, {}), COOL_SKIN.skin, {});
    saveResult(storage, content, { id: idFor(1), savedAt: dateFor(1) });
    const raw = storage.getItem(SAVED_STORAGE_KEY)!;
    expect(raw).not.toMatch(/data:|blob:|base64|http/);
    expect(listSaved(storage)[0]!.notes).toEqual(["noQuizAnswers"]);
  });
});
