import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en.json";
import sq from "@/i18n/messages/sq.json";
import { translator } from "@/i18n/messages";
import { metalList, tonePair, toneSentence } from "@/i18n/toneSentence";

const T = { en: translator("en"), sq: translator("sq") };

describe("plain tone wording (M7.5)", () => {
  it("builds the sentence the owners asked for", () => {
    expect(
      toneSentence(T.en, "en", {
        key: "tone.sentence.many",
        undertone: "warm",
        depth: "medium",
        metals: ["yellow-gold", "rose-gold"],
      }),
    ).toBe("Warm undertone · Medium depth → yellow gold & rose gold suit you best");
  });

  it("Albanian: same structure, the SPEC §13 verb (të rri / të rrinë)", () => {
    expect(
      toneSentence(T.sq, "sq", {
        key: "tone.sentence.many",
        undertone: "warm",
        depth: "medium",
        metals: ["yellow-gold", "rose-gold"],
      }),
    ).toBe("Nënton i ngrohtë · Thellësi mesatare → ar i verdhë dhe ar rozë të rrinë më mirë");
    expect(
      toneSentence(T.sq, "sq", {
        key: "tone.sentence.one",
        undertone: "cool",
        depth: "deep",
        metals: ["silver"],
      }),
    ).toMatch(/argjend të rri më mirë$/);
  });

  it("singular and balanced sentences", () => {
    expect(
      toneSentence(T.en, "en", {
        key: "tone.sentence.one",
        undertone: "cool",
        depth: "light",
        metals: ["silver"],
      }),
    ).toBe("Cool undertone · Light depth → silver suits you best");
    expect(
      toneSentence(T.en, "en", {
        key: "tone.sentence.balanced",
        undertone: "neutral",
        depth: "tan",
      }),
    ).toMatch(/^Neutral undertone · Tan depth → gold and silver/);
  });

  it("lists three metals with commas and the language's 'and'", () => {
    expect(metalList(T.en, "en", ["silver", "white-gold", "platinum"])).toBe(
      "silver, white gold & platinum",
    );
    expect(metalList(T.sq, "sq", ["silver", "white-gold", "platinum"])).toBe(
      "argjend, ar i bardhë dhe platin",
    );
  });

  it("pairs undertone and depth", () => {
    expect(tonePair(T.en, "neutral-warm", "very-deep")).toBe(
      "Neutral undertone, leaning warm · Very deep depth",
    );
  });

  it("has a phrase for every undertone and depth label in both languages", () => {
    for (const msgs of [en, sq]) {
      expect(Object.keys(msgs.tone.undertone).sort()).toEqual(Object.keys(en.undertone).sort());
      const depthLabels = Object.keys(en.depth).filter((k) => k !== "mstApprox");
      expect(Object.keys(msgs.tone.depth).sort()).toEqual(depthLabels.sort());
    }
  });

  it("never uses 'mat / matje' or 'vesh' for jewellery in the new Albanian strings", () => {
    const text = JSON.stringify([sq.tone, sq.landing.case, sq.landing.table]);
    expect(text).not.toMatch(/\bmat(je)?\b|\bvesh/i);
  });
});
