import { describe, expect, it } from "vitest";
import { CHEEK_DISAGREEMENT_DELTA_E } from "@/lib/analysis/config";
import { sampleSkin } from "@/lib/analysis/sampler";
import { hintFor } from "@/lib/camera";
import { checkPreviewFrame, cheekLightnessDiff } from "@/lib/camera/preview";
import {
  loadFixtureImage,
  loadFixtureLandmarks,
  noisy,
  solidImage,
  syntheticPoseFace,
  toPixels,
} from "../analysis/helpers";

const SKIN = { r: 196, g: 150, b: 124 };
const WALL = { r: 128, g: 128, b: 128 };

/** A 240 × 320 preview frame with a frontal face, lit evenly or with the left half shaded. */
function frame(opts: { faceWidthFraction?: number; shade?: number } = {}) {
  const shade = opts.shade ?? 1;
  const tex = noisy(SKIN, 6);
  const f = syntheticPoseFace(
    240,
    320,
    {},
    {
      background: WALL,
      faceWidthFraction: opts.faceWidthFraction ?? 0.55,
      skin: (x, y) => {
        const c = tex(x, y);
        const k = x < 120 ? shade : 1;
        return { r: Math.round(c.r * k), g: Math.round(c.g * k), b: Math.round(c.b * k) };
      },
    },
  );
  return { ...f, faces: [{ landmarksPx: f.landmarks, matrix: f.matrix }] };
}

describe("checkPreviewFrame (live check in the worker, D-042)", () => {
  it("an evenly lit frontal face, centred and large enough: ready", () => {
    const f = frame();
    const c = checkPreviewFrame(f.img, f.faces);
    expect(c.faces).toBe(1);
    expect(c.issues).not.toContain("FACE_TOO_SMALL");
    expect(c.face!.box.x + c.face!.box.width / 2).toBeCloseTo(0.5, 1);
    expect(c.face!.cheekLightnessDiff).toBeLessThan(2);
    expect(hintFor(c)).toBe("ready");
  });

  it("side light: one cheek much darker, and the hint says to face the window", () => {
    const f = frame({ shade: 0.6 });
    const c = checkPreviewFrame(f.img, f.faces);
    expect(c.face!.cheekLightnessDiff).toBeGreaterThan(10);
    expect(hintFor(c)).toBe("window");
  });

  it("a small face: move closer", () => {
    const f = frame({ faceWidthFraction: 0.15 });
    expect(hintFor(checkPreviewFrame(f.img, f.faces))).toBe("closer");
  });

  it("never reports blur (a moving preview is often blurred for a moment)", () => {
    const f = frame();
    const flat = solidImage(240, 320, SKIN); // no texture at all: BLURRY for a photo
    expect(checkPreviewFrame(flat, f.faces).issues).not.toContain("BLURRY");
  });

  it("no face or two faces: just the count", () => {
    const f = frame();
    expect(checkPreviewFrame(f.img, [])).toEqual({ faces: 0, issues: [], face: null });
    expect(checkPreviewFrame(f.img, [...f.faces, ...f.faces])).toEqual({
      faces: 2,
      issues: [],
      face: null,
    });
  });

  it("numbers only: survives structured cloning, no landmarks or pixels", () => {
    const f = frame();
    const c = checkPreviewFrame(f.img, f.faces);
    expect(structuredClone(c)).toEqual(c);
    expect(JSON.stringify(c).length).toBeLessThan(300);
  });
});

describe("cheekLightnessDiff", () => {
  it("is null when the cheeks are too small to judge", () => {
    const f = frame({ faceWidthFraction: 0.05 });
    expect(cheekLightnessDiff(f.img, f.landmarks)).toBeNull();
  });

  it("agrees with the analysis on the real portrait: side-lit, so the hint asks to face the window", () => {
    // The NASA studio portrait is lit from one side: the analysis flags unevenLighting (cheek
    // ΔE ≈ 10, ΔL* ≈ 8), so the live hint should say so too.
    const img = loadFixtureImage();
    const px = toPixels(loadFixtureLandmarks().faces[0]!.landmarks, img.width, img.height);
    expect(sampleSkin(img, px).unevenLighting).toBe(true);
    expect(cheekLightnessDiff(img, px)).toBeGreaterThan(CHEEK_DISAGREEMENT_DELTA_E);
  }, 20_000);
});
