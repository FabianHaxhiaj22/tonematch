import { describe, expect, it } from "vitest";
import { pointInPolygon } from "@/lib/analysis/geometry";
import {
  delaunay,
  edgeAlpha,
  edgeRevealKeys,
  MANNEQUIN_SEED,
  REVEAL_BAND,
  syntheticFace,
} from "@/lib/mannequin";
import { sphereBackground, sphereBase } from "@/lib/results/sphere";

describe("delaunay", () => {
  it("triangulates a square into two triangles and a fan around a centre point", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    expect(delaunay(square)).toHaveLength(2);
    expect(delaunay([...square, { x: 0.5, y: 0.5 }])).toHaveLength(4);
  });

  it("no point lies inside any triangle's circumcircle (the Delaunay property)", () => {
    const pts = Array.from({ length: 40 }, (_, i) => ({
      x: Math.cos(i * 2.399) * Math.sqrt(i),
      y: Math.sin(i * 2.399) * Math.sqrt(i),
    }));
    for (const [a, b, c] of delaunay(pts)) {
      const [A, B, C] = [pts[a]!, pts[b]!, pts[c]!];
      const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
      const ux =
        ((A.x ** 2 + A.y ** 2) * (B.y - C.y) +
          (B.x ** 2 + B.y ** 2) * (C.y - A.y) +
          (C.x ** 2 + C.y ** 2) * (A.y - B.y)) /
        d;
      const uy =
        ((A.x ** 2 + A.y ** 2) * (C.x - B.x) +
          (B.x ** 2 + B.y ** 2) * (A.x - C.x) +
          (C.x ** 2 + C.y ** 2) * (B.x - A.x)) /
        d;
      const r2 = (A.x - ux) ** 2 + (A.y - uy) ** 2;
      for (const p of pts) expect((p.x - ux) ** 2 + (p.y - uy) ** 2).toBeGreaterThan(r2 - 1e-9);
    }
  });
});

describe("syntheticFace (prototype A's mannequin)", () => {
  const face = syntheticFace();

  it("is deterministic for the prototype's seed", () => {
    expect(syntheticFace(MANNEQUIN_SEED)).toEqual(face);
    expect(syntheticFace(MANNEQUIN_SEED + 1).points).not.toEqual(face.points);
  });

  it("has a few hundred mesh points and valid, unique edges inside the face", () => {
    expect(face.points.length).toBeGreaterThan(200);
    expect(face.contour).toHaveLength(40);
    const keys = new Set(face.edges.map(([a, b]) => `${a}-${b}`));
    expect(keys.size).toBe(face.edges.length);
    for (const [a, b] of face.edges) {
      expect(a).toBeLessThan(b);
      expect(b).toBeLessThan(face.points.length);
    }
    // Every edge midpoint is on the face (eyes and lips are left open, like the prototype).
    for (const [a, b] of face.edges) {
      const m = {
        x: (face.points[a]!.x + face.points[b]!.x) / 2,
        y: (face.points[a]!.y + face.points[b]!.y) / 2,
      };
      const r = Math.hypot((m.x - face.cx) / face.rx, (m.y - face.cy) / face.ry);
      expect(r).toBeLessThan(1.05);
    }
  });

  it("the sampled regions sit inside the face outline", () => {
    for (const poly of Object.values(face.regions)) {
      for (const p of poly) expect(pointInPolygon(p, face.contour)).toBe(true);
    }
  });
});

describe("mesh reveal", () => {
  const face = syntheticFace();
  const keys = edgeRevealKeys(face);

  it("orders edges top (0) to bottom (1)", () => {
    expect(Math.min(...keys)).toBe(0);
    expect(Math.max(...keys)).toBe(1);
    const top = face.edges[keys.indexOf(0)]!;
    const bottom = face.edges[keys.indexOf(1)]!;
    expect(face.points[top[0]]!.y).toBeLessThan(face.points[bottom[0]]!.y);
  });

  it("fades each edge in over a short band; nothing at 0, everything at 1", () => {
    expect(keys.every((k) => edgeAlpha(0, k) === 0)).toBe(true);
    expect(keys.every((k) => edgeAlpha(1, k) === 1)).toBe(true);
    expect(edgeAlpha(0.5, 0.5)).toBeCloseTo((0.5 * (1 + REVEAL_BAND) - 0.5) / REVEAL_BAND);
  });

  it("handles a single edge (no spread)", () => {
    expect(edgeRevealKeys({ points: face.points, edges: [face.edges[0]!] })).toEqual([0]);
  });
});

describe("metal spheres", () => {
  it("use the data colour as the base, under the polish layers", () => {
    const bg = sphereBackground(["#d4af37"]);
    expect(bg.endsWith(", #d4af37")).toBe(true);
    expect(bg).toMatch(/^radial-gradient\(circle at 35% 30%/);
  });

  it("blend the stops of a mixed-metal swatch", () => {
    expect(sphereBase(["#d4af37", "#c0c0c0"])).toBe("linear-gradient(135deg, #d4af37, #c0c0c0)");
    expect(sphereBackground(["#d4af37", "#c0c0c0"])).toMatch(
      /linear-gradient\(135deg, #d4af37, #c0c0c0\)$/,
    );
  });

  it("refuse an empty swatch", () => {
    expect(() => sphereBase([])).toThrow(/empty/);
  });
});
