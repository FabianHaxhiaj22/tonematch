import { FaceLandmarker } from "@mediapipe/tasks-vision";
import { describe, expect, it } from "vitest";
import { buildSampledRegions, REGION_NAMES } from "@/lib/analysis/regions";
import {
  alphaBucket,
  edgeRevealOrder,
  fitContain,
  geometryBuffers,
  MESH_ALPHA_BUCKETS,
  packPoints,
  packRegions,
  revealCount,
  uniqueEdges,
} from "@/lib/scan";
import { loadFixtureLandmarks, toPixels } from "../analysis/helpers";

describe("uniqueEdges", () => {
  it("keeps each line once, low index first, and drops self-loops", () => {
    const edges = uniqueEdges([
      { start: 2, end: 1 },
      { start: 1, end: 2 },
      { start: 3, end: 3 },
      { start: 0, end: 4 },
    ]);
    expect(Array.from(edges)).toEqual([1, 2, 0, 4]);
  });

  it("MediaPipe's tessellation gives the 1,322 unique lines of the 468-point mesh", () => {
    const edges = uniqueEdges(FaceLandmarker.FACE_LANDMARKS_TESSELATION);
    expect(edges.length / 2).toBe(1322);
    expect(Math.max(...edges)).toBeLessThan(468);
  });
});

describe("edgeRevealOrder and revealCount", () => {
  const points = Float32Array.from([0, 0.9, 1, 0.9, 0.5, 0.1, 0.5, 0.5]);
  const edges = Uint16Array.from([0, 1, 2, 3, 1, 3]);

  it("orders lines top to bottom by their higher end", () => {
    expect(Array.from(edgeRevealOrder(points, edges))).toEqual([1, 2, 0]);
  });

  it("covers every line exactly once", () => {
    const g = loadFixtureLandmarks().faces[0]!;
    const all = uniqueEdges(FaceLandmarker.FACE_LANDMARKS_TESSELATION);
    const order = edgeRevealOrder(packPoints(g.landmarks), all);
    expect(new Set(order).size).toBe(all.length / 2);
  });

  it("shows none at 0, all at 1, and clamps", () => {
    expect(revealCount(10, 0)).toBe(0);
    expect(revealCount(10, 0.46)).toBe(5);
    expect(revealCount(10, 1)).toBe(10);
    expect(revealCount(10, 2)).toBe(10);
    expect(revealCount(10, -1)).toBe(0);
  });

  it("the newest lines are the brightest bucket", () => {
    expect(alphaBucket(0, 100)).toBe(0);
    expect(alphaBucket(99, 100)).toBe(MESH_ALPHA_BUCKETS - 1);
    expect(alphaBucket(100, 100)).toBe(MESH_ALPHA_BUCKETS - 1);
    expect(alphaBucket(5, 0)).toBe(0);
  });
});

describe("fitContain", () => {
  it("letterboxes a tall photo in a wide box, centred", () => {
    expect(fitContain({ width: 200, height: 100 }, { width: 50, height: 100 })).toEqual({
      x: 75,
      y: 0,
      width: 50,
      height: 100,
    });
  });

  it("fills a box of the same shape exactly", () => {
    expect(fitContain({ width: 320, height: 400 }, { width: 1280, height: 1600 })).toEqual({
      x: 0,
      y: 0,
      width: 320,
      height: 400,
    });
  });

  it("an empty box or photo gives an empty rect", () => {
    expect(fitContain({ width: 0, height: 100 }, { width: 10, height: 10 }).width).toBe(0);
    expect(fitContain({ width: 100, height: 100 }, { width: 0, height: 10 }).height).toBe(0);
  });
});

describe("packing the scan message", () => {
  it("points and region outlines become flat fractions of the photo", () => {
    const face = loadFixtureLandmarks().faces[0]!;
    const size = { width: 1000, height: 1250 };
    const points = packPoints(face.landmarks);
    expect(points.length).toBe(478 * 2);
    expect(points[0]).toBeCloseTo(face.landmarks[0]!.x, 5);
    expect(points[1]).toBeCloseTo(face.landmarks[0]!.y, 5);

    const px = toPixels(face.landmarks, size.width, size.height);
    const regions = packRegions(buildSampledRegions(px).regions, size);
    for (const name of REGION_NAMES) {
      expect(regions[name].length).toBeGreaterThanOrEqual(6);
      for (const v of regions[name]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it("lists every buffer for transfer", () => {
    const g = {
      width: 1,
      height: 1,
      points: new Float32Array(4),
      edges: new Uint16Array(2),
      regions: {
        rightCheek: new Float32Array(6),
        leftCheek: new Float32Array(6),
        forehead: new Float32Array(6),
      },
    };
    expect(geometryBuffers(g)).toHaveLength(5);
  });
});
