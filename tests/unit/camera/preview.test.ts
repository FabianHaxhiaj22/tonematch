import { describe, expect, it } from "vitest";
import { FACE_OVAL_RING } from "@/lib/analysis/config";
import { checkPreviewFrame, sideLumaRatio } from "@/lib/camera/preview";
import { hintFor } from "@/lib/camera";
import { noisy, solidImage, syntheticPoseFace } from "../analysis/helpers";

const SKIN = { r: 196, g: 150, b: 124 };
const WALL = { r: 128, g: 128, b: 128 };

/** A 240 × 320 preview frame with a frontal face, lit evenly or from one side. */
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
        const k = x < 120 ? shade : 1; // left half darker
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
    expect(c.face!.sideLumaRatio).toBeGreaterThan(0.9);
    expect(hintFor(c)).toBe("ready");
  });

  it("a face in side light: the darker half is reported, and the hint says to face the window", () => {
    const f = frame({ shade: 0.55 });
    const c = checkPreviewFrame(f.img, f.faces);
    expect(c.face!.sideLumaRatio).toBeLessThan(0.7);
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

describe("sideLumaRatio", () => {
  it("is null when either half is too small to judge", () => {
    const f = frame();
    const oval = FACE_OVAL_RING.map((i) => f.landmarks[i]!);
    expect(sideLumaRatio(f.img, oval, -10)).toBeNull(); // everything on the right
    expect(sideLumaRatio(f.img, oval, 10_000)).toBeNull(); // everything on the left
  });

  it("is null for a black face (no light to compare)", () => {
    const f = frame();
    const oval = FACE_OVAL_RING.map((i) => f.landmarks[i]!);
    expect(sideLumaRatio(solidImage(240, 320, { r: 0, g: 0, b: 0 }), oval, 120)).toBeNull();
  });
});
