import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import { DEPTH_TONES } from "@/lib/landing/config";
import { mixHex, shiftAt } from "@/lib/landing/shift";

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");

describe("mixHex", () => {
  it("returns the ends at 0 and 1 and the middle at 0.5", () => {
    expect(mixHex("#000000", "#ffffff", 0)).toBe("#000000");
    expect(mixHex("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
  });
});

describe("shiftAt", () => {
  const last = DEPTH_TONES.length - 1;
  it("starts on the lightest tone and ends on the deepest", () => {
    expect(shiftAt(0)).toMatchObject({ hex: DEPTH_TONES[0]!.hex, index: 0 });
    expect(shiftAt(1)).toMatchObject({ hex: DEPTH_TONES[last]!.hex, index: last });
  });
  it("clamps outside 0–1", () => {
    expect(shiftAt(-3).index).toBe(0);
    expect(shiftAt(9).index).toBe(last);
  });
  it("moves through the tones in order, labelling the nearest", () => {
    const idx = [0, 0.2, 0.4, 0.6, 0.8, 1].map((p) => shiftAt(p).index);
    expect(idx).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it("picks ink or white text, whichever reads better, on every step", () => {
    for (let p = 0; p <= 1; p += 0.01) {
      const { hex, text } = shiftAt(p);
      expect(contrastRatio(text, hex)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("DEPTH_TONES", () => {
  it("match the --tm-depth-* tokens in globals.css", () => {
    for (const tone of DEPTH_TONES) {
      const m = css.match(new RegExp(`--tm-depth-${tone.depth}:\\s*(#[0-9a-f]{6})`, "i"));
      expect(m?.[1]?.toLowerCase()).toBe(tone.hex);
    }
  });
});
