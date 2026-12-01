import { describe, expect, it } from "vitest";
import {
  calibratePhoto,
  calibrationSwatches,
  moveMarker,
  pointToPixel,
} from "@/lib/analysis/calibration";
import { analysePhoto } from "@/lib/analysis/pipeline";
import { CALIBRATION_MARKER_STEP } from "@/lib/analysis/config";
import { measureWhitePatch } from "@/lib/analysis/whiteBalance";
import { hexToRgb } from "@/lib/color";
import { noisy, solidImage, syntheticFace } from "./helpers";

describe("pointToPixel (where the user tapped)", () => {
  it("maps fractions to pixel indices inside the image", () => {
    expect(pointToPixel({ x: 0, y: 0 }, 1600, 1200)).toEqual({ x: 0, y: 0 });
    expect(pointToPixel({ x: 0.5, y: 0.25 }, 1600, 1200)).toEqual({ x: 800, y: 300 });
    expect(pointToPixel({ x: 1, y: 1 }, 1600, 1200)).toEqual({ x: 1599, y: 1199 });
  });

  it("clamps points outside the photo and treats NaN as the centre", () => {
    expect(pointToPixel({ x: -0.2, y: 1.4 }, 100, 50)).toEqual({ x: 0, y: 49 });
    expect(pointToPixel({ x: Number.NaN, y: 0.5 }, 100, 50)).toEqual({ x: 50, y: 25 });
  });
});

describe("moveMarker (keyboard alternative to tapping)", () => {
  it("moves by one step per arrow key", () => {
    const p = { x: 0.5, y: 0.5 };
    expect(moveMarker(p, "ArrowLeft")).toEqual({ x: 0.5 - CALIBRATION_MARKER_STEP, y: 0.5 });
    expect(moveMarker(p, "ArrowRight")).toEqual({ x: 0.5 + CALIBRATION_MARKER_STEP, y: 0.5 });
    expect(moveMarker(p, "ArrowUp")).toEqual({ x: 0.5, y: 0.5 - CALIBRATION_MARKER_STEP });
    expect(moveMarker(p, "ArrowDown")).toEqual({ x: 0.5, y: 0.5 + CALIBRATION_MARKER_STEP });
  });

  it("stays inside the photo and ignores other keys", () => {
    expect(moveMarker({ x: 0, y: 1 }, "ArrowLeft")).toEqual({ x: 0, y: 1 });
    expect(moveMarker({ x: 0, y: 1 }, "ArrowDown")).toEqual({ x: 0, y: 1 });
    expect(moveMarker({ x: 0.5, y: 0.5 }, "Enter")).toBeNull();
  });
});

describe("calibrationSwatches (before/after preview)", () => {
  it("a warm-tinted sheet of paper turns neutral; skin colours are shown as given", () => {
    const paper = solidImage(40, 40, { r: 235, g: 222, b: 196 }); // paper under warm light
    const patch = measureWhitePatch(paper, 20, 20);
    expect(patch.ok).toBe(true);
    if (!patch.ok) return;
    const s = calibrationSwatches(
      patch.patchMean,
      patch.gains,
      { L: 65, a: 14, b: 20 },
      { L: 65, a: 12, b: 14 },
    );
    expect(s.paperBefore).toBe("#ebdec4");
    const after = hexToRgb(s.paperAfter);
    expect(
      Math.max(after.r, after.g, after.b) - Math.min(after.r, after.g, after.b),
    ).toBeLessThanOrEqual(1);
    expect(s.skinBefore).toMatch(/^#[0-9a-f]{6}$/);
    expect(s.skinAfter).not.toBe(s.skinBefore);
  });
});

describe("calibratePhoto (worker step, M7)", () => {
  /** A synthetic face (textured skin on a grey wall) with a warm-lit sheet of paper top-left. */
  function photoWithPaper() {
    const f = syntheticFace(400, 500, {
      background: (x, y) =>
        x < 80 && y < 80
          ? { r: 236, g: 224, b: 200 }
          : x > 340 && y > 440
            ? { r: 20, g: 20, b: 22 }
            : { r: 120, g: 122, b: 125 },
      skin: noisy({ r: 200, g: 152, b: 124 }, 6),
    });
    const lm = f.landmarks.map((p) => ({ x: p.x / 400, y: p.y / 500 }));
    return { img: f.img, faces: [{ landmarks: lm, matrix: f.matrix }] };
  }

  it("paper: neutral gains, and a calibrated analysis of the same photo", () => {
    const { img, faces } = photoWithPaper();
    const before = analysePhoto(img, faces);
    const r = calibratePhoto(img, faces, { x: 40 / 400, y: 40 / 500 });
    expect(r.ok).toBe(true);
    if (!r.ok || before.kind !== "analysed") return;
    expect(r.gains.b).toBeGreaterThan(1); // warm light: blue is boosted
    expect(r.gains.r).toBeLessThan(1);
    expect(r.summary.evidence.calibrated).toBe(true);
    expect(before.summary.evidence.calibrated).toBe(false);
    // The warm cast is taken out of the skin too: its b* (yellowness) drops.
    expect(r.summary.skin.b).toBeLessThan(before.summary.skin.b);
    expect(structuredClone(r)).toEqual(r);
  });

  it("a tap on the face is refused by position, before measuring", () => {
    const { img, faces } = photoWithPaper();
    expect(calibratePhoto(img, faces, { x: 0.5, y: 0.5 })).toEqual({
      ok: false,
      reason: "ON_FACE",
    });
  });

  it("too dark or clipped patches pass on the white-balance reason", () => {
    const { img, faces } = photoWithPaper();
    expect(calibratePhoto(img, faces, { x: 370 / 400, y: 470 / 500 })).toEqual({
      ok: false,
      reason: "TOO_DARK",
    });
    const white = solidImage(40, 40, { r: 255, g: 255, b: 255 });
    expect(calibratePhoto(white, [], { x: 0.5, y: 0.5 })).toEqual({ ok: false, reason: "CLIPPED" });
  });

  it("a photo without a face can't be re-analysed", () => {
    const paper = solidImage(40, 40, { r: 236, g: 224, b: 200 });
    expect(calibratePhoto(paper, [], { x: 0.5, y: 0.5 })).toEqual({
      ok: false,
      reason: "NOT_ANALYSED",
    });
  });
});
