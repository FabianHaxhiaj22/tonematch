import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en.json";
import sq from "@/i18n/messages/sq.json";
import review from "@/i18n/review/sq.json";
import { flattenMessages, getMessage, translator } from "@/i18n/messages";

const EN = flattenMessages(en);
const SQ = flattenMessages(sq);
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("message files", () => {
  it("sq has exactly the same keys as en", () => {
    expect(Object.keys(SQ).sort()).toEqual(Object.keys(EN).sort());
  });

  it("every string is non-empty and uses the same placeholders in both languages", () => {
    for (const [key, value] of Object.entries(EN)) {
      expect(value.trim(), key).not.toBe("");
      expect(SQ[key]!.trim(), key).not.toBe("");
      expect(placeholders(SQ[key]!), key).toEqual(placeholders(value));
    }
  });

  it("every Albanian string has a native-review status (all drafts start as needs-native-review)", () => {
    const status = review.strings as Record<string, string>;
    expect(Object.keys(status).sort()).toEqual(Object.keys(SQ).sort());
    for (const s of Object.values(status)) expect(["needs-native-review", "reviewed"]).toContain(s);
  });

  // D-026: results and notes never tell the user they wear makeup (blush/flushing only shifts
  // weights). The photo tips are the exception: advice before the photo, as D-025 and
  // SPEC §3 ask for ("no makeup on the cheeks if possible"), never a detection claim (D-034).
  // The FAQ answer on the same question is advice too (M6d, D-041).
  const MAKEUP = /make-?up|blush|bronzer|grim|ruzh|pudër/i;
  const PHOTO_ADVICE = ["photo.tips.", "faq.items.makeup."];

  it("never mentions makeup outside the photo advice", () => {
    for (const messages of [EN, SQ]) {
      for (const [key, text] of Object.entries(messages)) {
        if (!PHOTO_ADVICE.some((p) => key.startsWith(p))) expect(text, key).not.toMatch(MAKEUP);
      }
    }
  });

  it("the FAQ makeup answer is advice, never a claim to detect makeup", () => {
    expect(EN["faq.items.makeup.a"]).toMatch(/can't tell makeup from skin/);
    expect(SQ["faq.items.makeup.a"]).toMatch(/nuk e dallon dot grimin/i);
    for (const messages of [EN, SQ]) {
      for (const text of Object.values(messages)) {
        expect(text).not.toMatch(/\b(we|it) detects? (makeup|filters)\b/i);
      }
    }
  });

  // M6d: unfinished copy is marked with white square brackets (pnpm content:check). A marker in
  // one language must have a counterpart in the other, so neither page silently drops it.
  const markers = (s: string) => s.match(/⟦[^⟧]*⟧/g)?.length ?? 0;

  it("placeholders appear in the same strings in both languages", () => {
    for (const [key, value] of Object.entries(EN)) {
      expect(markers(SQ[key]!), key).toBe(markers(value));
    }
  });

  it("the photo tips advise against makeup on the cheeks in both languages", () => {
    expect(EN["photo.tips.items.cheeks"]).toMatch(MAKEUP);
    expect(SQ["photo.tips.items.cheeks"]).toMatch(MAKEUP);
  });

  it("labels the MST value as approximate in both languages", () => {
    expect(EN["depth.mstApprox"]).toMatch(/approximate/i);
    expect(SQ["depth.mstApprox"]).toMatch(/përafërsisht/i);
  });
});

describe("getMessage / translator", () => {
  it("looks up nested keys and fills placeholders", () => {
    expect(getMessage("en", "quiz.progress", { current: 2, total: 4 })).toBe("Question 2 of 4");
    expect(translator("sq")("quiz.progress", { current: 2, total: 4 })).toBe("Pyetja 2 nga 4");
  });

  it("leaves unknown placeholders as they are", () => {
    expect(getMessage("en", "quiz.progress", { current: 1 })).toBe("Question 1 of {total}");
  });

  it("returns the string unchanged without values", () => {
    expect(getMessage("en", "quiz.back")).toBe("Back");
  });

  it("throws on a key that is not a string", () => {
    // @ts-expect-error: "quiz" is a group, not a message
    expect(() => getMessage("en", "quiz")).toThrow(/Missing message/);
  });
});

/**
 * Albanian style guards (SPEC §13; owners 2026-12-01 and 2026-12-12), so these rules stop
 * slipping back in:
 * - "the result, never the photo" is "jo fotoja", never "kurrë foto…";
 * - the app never "measures" ("mat / matje"), except in "jo matje shkencore"; "mat" is allowed only
 *   as the matte finish, in the finish advice.
 */
describe("Albanian style guards", () => {
  /**
   * "pa e nxjerrë kurrë foton nga pajisja jote" ("without ever taking the photo off your device",
   * reviewed in M6d) is the other sense of the words, not "never the photo".
   */
  const KURRE_FOTO_ALLOWED = new Set(["meta.about.description"]);
  /** The strings where "mat" is the matte finish (next to shine or satin). */
  const MATTE_KEYS = new Set([
    "styles.finishes.lighter",
    "styles.finishes.medium",
    "guide.depth.approx",
  ]);
  /** Forms of "mat" (to measure) and "matje" (measurement), as whole words. */
  const MEASURE =
    /(?<!\p{L})(mat|mati|matin|matim|matni|matën|matet|matej|matem|matur|matura|mas|masin|matës\p{L}*|matj\p{L}*)(?!\p{L})/giu;
  const measureWords = (text: string) =>
    [...text.replaceAll(/jo matje shkencore/giu, "").matchAll(MEASURE)].map((m) => m[0]);

  it("the measure pattern catches the forms and leaves other words alone", () => {
    expect(measureWords("Nuanca matet; Matja; një matës; e matur; mas")).toEqual([
      "matet",
      "Matja",
      "matës",
      "matur",
      "mas",
    ]);
    expect(measureWords("matrica, formati, automatike, materiale, jo matje shkencore")).toEqual([]);
  });

  it('never says "kurrë foto…"', () => {
    for (const [key, text] of Object.entries(SQ)) {
      if (!KURRE_FOTO_ALLOWED.has(key)) expect(text, key).not.toMatch(/kurrë foto/iu);
    }
  });

  it('never uses "mat / matje" except "jo matje shkencore" and the matte finish', () => {
    for (const [key, text] of Object.entries(SQ)) {
      const words = measureWords(text).filter((w) => !(MATTE_KEYS.has(key) && w === "mat"));
      expect(words, key).toEqual([]);
    }
    // The matte-finish strings really are about the finish.
    for (const key of MATTE_KEYS) expect(SQ[key], key).toMatch(/shkëlqim|satin/u);
  });
});
