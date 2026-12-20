import { describe, expect, it } from "vitest";
import type { Rgb255 } from "@/lib/color";
import { calibratePhoto } from "@/lib/analysis/calibration";
import { PAPER_REGION_GRID_LONG_SIDE } from "@/lib/analysis/config";
import { looksLikeBackground, similarRegion } from "@/lib/analysis/paperRegion";
import { imageFrom, noisy, syntheticFace } from "./helpers";

const W = 480;
const H = 640;
const WALL: Rgb255 = { r: 232, g: 228, b: 218 }; // off-white wall: passes the patch checks
const PAPER: Rgb255 = { r: 244, g: 240, b: 228 }; // the sheet, under the same light
const SHIRT: Rgb255 = { r: 40, g: 52, b: 70 };
const SKIN: Rgb255 = { r: 200, g: 152, b: 124 };

type Rect = { x0: number; y0: number; x1: number; y1: number };
const inside = (r: Rect, x: number, y: number) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1;

/**
 * A selfie in front of a wall: the head (an ellipse) in the middle, the shirt across the bottom
 * fifth, and a sheet of paper at `paper`. `wall` and `noise` vary the background.
 */
function selfie({
  paper,
  wall = () => WALL,
  noise = 0,
}: {
  paper?: Rect;
  wall?: (x: number, y: number) => Rgb255;
  noise?: number;
}) {
  const jitter = noisy({ r: 0, g: 0, b: 0 }, noise);
  return imageFrom(W, H, (x, y) => {
    const j = jitter(x, y);
    const add = (c: Rgb255) => ({ r: c.r + j.r, g: c.g + j.g, b: c.b + j.b });
    if (paper && inside(paper, x, y)) return add(PAPER);
    if (((x - 240) / 120) ** 2 + ((y - 270) / 160) ** 2 <= 1) return add(SKIN);
    if (y >= 0.8 * H) return add(SHIRT);
    return add(wall(x, y));
  });
}

describe("similarRegion and looksLikeBackground (paper or wall, D-046)", () => {
  it("a tap on the wall grows around the head to the top and both sides", () => {
    const img = selfie({});
    for (const [x, y] of [
      [30, 30],
      [450, 60],
      [240, 20],
      [20, 300],
    ] as const) {
      const r = similarRegion(img, x, y);
      expect(r.edges).toMatchObject({ top: true, left: true, right: true });
      expect(r.edges.bottom).toBe(false); // the shirt
      expect(looksLikeBackground(r)).toBe(true);
    }
  });

  it("a sheet held in front of the shirt is its own bounded region", () => {
    const paper = { x0: 40, y0: 530, x1: 200, y1: 620 };
    const r = similarRegion(selfie({ paper }), 120, 575);
    expect(r.edges).toEqual({ top: false, bottom: false, left: false, right: false });
    expect(r.area).toBeCloseTo((160 * 90) / (W * H), 2);
    expect(looksLikeBackground(r)).toBe(false);
  });

  it("a sheet cut off by the frame passes: the corner, or the whole width at the bottom", () => {
    const corner = similarRegion(selfie({ paper: { x0: 0, y0: 460, x1: 180, y1: H } }), 60, 560);
    expect(corner.edges).toMatchObject({ left: true, bottom: true, top: false });
    expect(looksLikeBackground(corner)).toBe(false);
    const wide = similarRegion(selfie({ paper: { x0: 0, y0: 520, x1: W, y1: H } }), 240, 600);
    expect(wide.edges).toMatchObject({ left: true, right: true, bottom: true, top: false });
    expect(looksLikeBackground(wide)).toBe(false);
  });

  it("a sheet held up beside the face, reaching the top edge, passes", () => {
    const r = similarRegion(selfie({ paper: { x0: 380, y0: 0, x1: W, y1: 300 } }), 430, 150);
    expect(r.edges).toMatchObject({ top: true, right: true, left: false });
    expect(looksLikeBackground(r)).toBe(false);
  });

  it("noise and a soft shading across the wall don't break the region up", () => {
    const shaded = (x: number, y: number): Rgb255 => {
      const k = 1 - (0.06 * (x + y)) / (W + H); // up to 6% darker towards the bottom-right
      return { r: WALL.r * k, g: WALL.g * k, b: WALL.b * k };
    };
    const r = similarRegion(selfie({ wall: shaded, noise: 6 }), 30, 30);
    expect(looksLikeBackground(r)).toBe(true);
  });

  it("a sheet held against a duller wall stays separate", () => {
    const paper = { x0: 360, y0: 120, x1: 460, y1: 260 };
    const dull = (): Rgb255 => ({ r: 214, g: 210, b: 200 }); // ΔE ≈ 11 below the paper
    const r = similarRegion(selfie({ paper, wall: dull }), 410, 190);
    expect(looksLikeBackground(r)).toBe(false);
  });

  it("known limit: a sheet nearly the colour of the wall behind it merges with the wall", () => {
    // ΔE ≈ 4.5 between them, blurred by the cells along the sheet's edge: one region, refused.
    // The tester can still skip; documented in D-046.
    const paper = { x0: 361, y0: 121, x1: 460, y1: 260 };
    const r = similarRegion(selfie({ paper }), 410, 190);
    expect(looksLikeBackground(r)).toBe(true);
  });

  it("works on tiny images and taps at the very edge", () => {
    const tiny = imageFrom(3, 2, () => WALL);
    const r = similarRegion(tiny, 2, 1);
    expect(r.edges).toEqual({ top: true, bottom: true, left: true, right: true });
    expect(r.area).toBe(1);
    // A photo with the long side over the grid size uses blocks of pixels.
    const wide = imageFrom(PAPER_REGION_GRID_LONG_SIDE * 3 + 1, 30, () => WALL);
    expect(similarRegion(wide, wide.width - 1, 29).area).toBe(1);
  });
});

describe("calibratePhoto refuses the background", () => {
  /** A synthetic face (textured skin) on an off-white wall, with a sheet of paper bottom-left. */
  function photo() {
    const f = syntheticFace(400, 500, {
      background: (x, y) => (x < 90 && y > 400 && y < 480 ? PAPER : WALL),
      skin: noisy(SKIN, 6),
    });
    const lm = f.landmarks.map((p) => ({ x: p.x / 400, y: p.y / 500 }));
    return { img: f.img, faces: [{ landmarks: lm, matrix: f.matrix }] };
  }

  it("the wall is refused as BACKGROUND; the paper still calibrates", () => {
    const { img, faces } = photo();
    expect(calibratePhoto(img, faces, { x: 0.05, y: 0.05 })).toEqual({
      ok: false,
      reason: "BACKGROUND",
    });
    const paper = calibratePhoto(img, faces, { x: 45 / 400, y: 440 / 500 });
    expect(paper.ok).toBe(true);
  });
});
