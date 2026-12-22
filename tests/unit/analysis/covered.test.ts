import { describe, expect, it } from "vitest";
import type { Rgb255 } from "@/lib/color";
import { buildSampledRegions, type Point } from "@/lib/analysis/regions";
import { rasterizePolygon, type RgbaImage } from "@/lib/analysis/image";
import { analysePhotoParts } from "@/lib/analysis/pipeline";
import { sampleSkin } from "@/lib/analysis/sampler";
import { depthFromLab } from "@/lib/analysis/depth";
import type { RegionName } from "@/lib/analysis/config";
import { noisy, setPixel, syntheticFace } from "./helpers";

const FAIR: Rgb255 = { r: 224, g: 182, b: 160 };
const DEEP: Rgb255 = { r: 104, g: 70, b: 52 };
const BACKGROUND: Rgb255 = { r: 160, g: 160, b: 160 };
const BROWN_HAIR: Rgb255 = { r: 58, g: 40, b: 30 };
const BLACK_HAIR: Rgb255 = { r: 24, g: 22, b: 22 };
const BLONDE_HAIR: Rgb255 = { r: 196, g: 164, b: 92 };

/** A synthetic face with some regions painted over, `share` of each one's height from the top. */
function face(skin: Rgb255, paint: Partial<Record<RegionName, Rgb255>> = {}, share = 1) {
  const f = syntheticFace(800, 1000, { background: BACKGROUND, skin: noisy(skin, 4) });
  for (const [name, colour] of Object.entries(paint)) {
    paintRegion(f.img, f.landmarks, name as RegionName, colour, share);
  }
  return f;
}

function paintRegion(
  img: RgbaImage,
  landmarks: readonly Point[],
  name: RegionName,
  colour: Rgb255,
  share: number,
) {
  const polygon = buildSampledRegions(landmarks).regions[name];
  const ys = polygon.map((p) => p.y);
  const limit = Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * share;
  const jitter = noisy(colour, 4, 7);
  for (const p of rasterizePolygon(polygon, img.width, img.height)) {
    const x = p % img.width;
    const y = Math.floor(p / img.width);
    if (y <= limit) setPixel(img, x, y, jitter(x, y));
  }
}

const sample = (f: ReturnType<typeof face>) => sampleSkin(f.img, f.landmarks);

describe("covered skin regions", () => {
  it("finds nothing covered on a bare face, light or deep", () => {
    expect(sample(face(FAIR)).coveredRegions).toEqual([]);
    expect(sample(face(DEEP)).coveredRegions).toEqual([]);
  });

  it.each([
    ["brown fringe on fair skin", FAIR, BROWN_HAIR],
    ["black fringe on fair skin", FAIR, BLACK_HAIR],
    ["blonde fringe on fair skin", FAIR, BLONDE_HAIR],
    ["black fringe on deep skin", DEEP, BLACK_HAIR],
  ])("leaves out a forehead under a %s", (_name, skin, hair) => {
    const s = sample(face(skin, { forehead: hair }));
    expect(s.coveredRegions).toEqual(["forehead"]);
    expect(s.usedRegions).toEqual(["rightCheek", "leftCheek"]);
    expect(s.weights.forehead).toBe(0);
  });

  it("reads the same depth with a fringe as without one, and no cheek redness", () => {
    const bare = sample(face(FAIR));
    const fringe = sample(face(FAIR, { forehead: BROWN_HAIR }));
    expect(depthFromLab(fringe.overall!).mstApprox).toBe(depthFromLab(bare.overall!).mstApprox);
    expect(fringe.weightReasons).not.toContain("cheekRedness");
  });

  it("leaves out a forehead that is mostly, not wholly, under hair", () => {
    expect(sample(face(FAIR, { forehead: BROWN_HAIR }, 0.65)).coveredRegions).toEqual(["forehead"]);
  });

  it("keeps a forehead with a few strands over it", () => {
    expect(sample(face(FAIR, { forehead: BROWN_HAIR }, 0.15)).coveredRegions).toEqual([]);
  });

  it.each(["rightCheek", "leftCheek"] as const)("leaves out a %s covered by hair", (cheek) => {
    const s = sample(face(FAIR, { [cheek]: BROWN_HAIR }));
    expect(s.coveredRegions).toEqual([cheek]);
    expect(s.usedRegions).not.toContain(cheek);
    expect(s.cheekDeltaE).toBeNull();
    expect(s.unevenLighting).toBe(false);
  });

  it("reads from the forehead alone when hair covers both cheeks", () => {
    const s = sample(face(FAIR, { rightCheek: BROWN_HAIR, leftCheek: BROWN_HAIR }));
    expect(s.coveredRegions).toEqual(["rightCheek", "leftCheek"]);
    expect(s.usedRegions).toEqual(["forehead"]);
  });

  it("does not call blushed cheeks or ordinary side light a covering", () => {
    const blush: Rgb255 = { r: 222, g: 150, b: 142 };
    expect(sample(face(FAIR, { rightCheek: blush, leftCheek: blush })).coveredRegions).toEqual([]);
    const shaded: Rgb255 = { r: 190, g: 152, b: 133 };
    expect(sample(face(FAIR, { leftCheek: shaded })).coveredRegions).toEqual([]);
  });

  it("judges nothing when no region has a skin-like colour (grey or strongly cast photo)", () => {
    const grey: Rgb255 = { r: 150, g: 150, b: 150 };
    const s = sample(face(grey, { forehead: BLACK_HAIR }));
    expect(s.coveredRegions).toEqual([]);
  });

  it("warns about the covered forehead, so the photo does not pass every check", () => {
    const f = face(FAIR, { forehead: BROWN_HAIR });
    const landmarks = f.landmarks.map((p) => ({ x: p.x / f.img.width, y: p.y / f.img.height }));
    const { analysis } = analysePhotoParts(f.img, [{ landmarks, matrix: f.matrix }]);
    expect(analysis.kind).toBe("analysed");
    if (analysis.kind !== "analysed") return;
    expect(analysis.warnings.map((w) => w.code)).toContain("FOREHEAD_COVERED");
    expect(analysis.summary.evidence.overriddenIssues.map((w) => w.code)).toContain(
      "FOREHEAD_COVERED",
    );
    expect(analysis.summary.evidence.cheekRedness).toBe(false);
  });
});
