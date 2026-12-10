/**
 * What each answer card on the refine screen draws (M7.5 PR 3, D-043), as plain data. The SVG
 * itself lives in src/features/quiz/AnswerArt.tsx; keeping the choices here makes them testable
 * and keeps colours out of the component.
 */
import type { QuizAnswer, QuizQuestion } from "@/lib/analysis/undertone";
import { labToSrgb, rgbToHex, type Lab } from "@/lib/color";
import { CAST_SHIFT, FABRIC_COLOURS, FALLBACK_SKIN_LAB, VEIN_COLOURS } from "./config";

export type ArtMetal = "gold" | "silver";

export type AnswerArt =
  | { kind: "unsure" }
  | { kind: "veins"; skin: string; veins: readonly string[] }
  | { kind: "cast"; skin: string; tinted: string }
  | { kind: "metal"; skin: string; metals: readonly ArtMetal[] }
  | { kind: "fabric"; skin: string; fabrics: readonly string[] };

/** Lab → display hex (clamped into sRGB, like the results page's swatch). */
export function labHex(lab: Lab): string {
  return rgbToHex(labToSrgb(lab));
}

/** The skin the cards draw: the sampled colour, or the illustrative fallback without a photo. */
export function artSkin(sampled: Lab | null): Lab {
  return sampled ?? FALLBACK_SKIN_LAB;
}

/** The skin with a daylight cast for one answer of the daylight question. */
export function castLab(skin: Lab, answer: "cool" | "warm" | "neutral"): Lab {
  const s = CAST_SHIFT[answer];
  return { L: skin.L + s.dL, a: skin.a + s.da, b: skin.b + s.db };
}

const METALS: Record<"cool" | "warm" | "neutral", readonly ArtMetal[]> = {
  cool: ["silver"],
  warm: ["gold"],
  neutral: ["gold", "silver"],
};

const FABRICS: Record<"cool" | "warm" | "neutral", readonly string[]> = {
  cool: [FABRIC_COLOURS.white],
  warm: [FABRIC_COLOURS.cream],
  neutral: [FABRIC_COLOURS.white, FABRIC_COLOURS.cream],
};

/** The illustration for one answer card. "Not sure" always gets the same neutral mark. */
export function answerArt(question: QuizQuestion, answer: QuizAnswer, skinLab: Lab): AnswerArt {
  if (answer === "unsure") return { kind: "unsure" };
  const skin = labHex(skinLab);
  switch (question) {
    case "veins":
      return { kind: "veins", skin, veins: VEIN_COLOURS[answer] };
    case "daylight":
      return { kind: "cast", skin, tinted: labHex(castLab(skinLab, answer)) };
    case "metal":
      return { kind: "metal", skin, metals: METALS[answer] };
    case "white":
      return { kind: "fabric", skin, fabrics: FABRICS[answer] };
  }
}
