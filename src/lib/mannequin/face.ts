/**
 * The landing mannequin's geometry (M7.5, D-043): an abstract face with closed eyes and a mesh
 * over it, ported unchanged from the M7.5 prototype A ("Lumière") `TM.syntheticFace(7)` that the
 * owners chose to keep exactly as it looks. Pure and deterministic (seeded).
 *
 * Units: the drawing's height is 1; the face is drawn in a column `aspect` wide. The many small
 * coefficients below are the artwork's proportions (where the eyes, brows, lips and rings sit),
 * copied from the prototype as drawing data, not thresholds.
 */
import { pointInPolygon, type Point } from "@/lib/analysis/geometry";
import { delaunay } from "./delaunay";

export type MeshPoint = Point & { z: number };

export type MannequinFace = {
  /** Width of the drawing column as a share of its height. */
  aspect: number;
  /** Face centre and radii (drawing units). */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  points: MeshPoint[];
  /** Unique mesh edges as [low, high] point indices. */
  edges: [number, number][];
  contour: Point[];
  features: { eyeL: Point[]; eyeR: Point[]; lips: Point[]; browL: Point[]; browR: Point[] };
  regions: { rightCheek: Point[]; leftCheek: Point[]; forehead: Point[] };
  hairline: number;
};

/** The prototype's seed: the same mesh on every visit. */
export const MANNEQUIN_SEED = 7;

/** Linear congruential generator (Numerical Recipes constants), as in the prototype. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

export function syntheticFace(seed = MANNEQUIN_SEED): MannequinFace {
  const rnd = seeded(seed);
  const aspect = 0.75;
  const cx = aspect / 2;
  const cy = 0.42;
  const rx = 0.19;
  const ry = 0.27;
  const contourAt = (t: number, k = 1, oy = 0): MeshPoint => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    let w = 1 - 0.24 * Math.pow(Math.max(0, -c), 2.2);
    w *= 1 - 0.06 * Math.pow(Math.max(0, c), 3);
    return { x: cx + rx * k * s * w, y: cy + oy + ry * k * -c, z: 0 };
  };
  const contour: MeshPoint[] = [];
  for (let i = 0; i < 40; i++) contour.push(contourAt((i / 40) * Math.PI * 2));
  const eyeY = cy - 0.08 * ry;
  const browY = eyeY - 0.14 * ry;
  const lipY = cy + 0.43 * ry;
  const noseY = cy + 0.2 * ry;
  const ell = (ex: number, ey: number, ax: number, ay: number, n: number, rot = 0): MeshPoint[] =>
    Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2 + rot;
      return { x: ex + ax * Math.cos(t), y: ey + ay * Math.sin(t), z: 0 };
    });
  const eyeL = ell(cx - 0.4 * rx, eyeY, 0.15 * rx, 0.05 * ry, 10);
  const eyeR = ell(cx + 0.4 * rx, eyeY, 0.15 * rx, 0.05 * ry, 10);
  const lips = ell(cx, lipY, 0.36 * rx, 0.075 * ry, 12);
  const browArc = (sx: number): MeshPoint[] =>
    Array.from({ length: 6 }, (_, i) => {
      const u = i / 5;
      return {
        x: cx + sx * (0.2 * rx + u * 0.38 * rx),
        y: browY - Math.sin(u * Math.PI) * 0.035 * ry,
        z: 0,
      };
    });
  const browL = browArc(-1).reverse();
  const browR = browArc(1);
  const nose: MeshPoint[] = [
    { x: cx, y: eyeY + 0.02 * ry },
    { x: cx, y: eyeY + 0.12 * ry },
    { x: cx, y: noseY - 0.05 * ry },
    { x: cx, y: noseY + 0.02 * ry },
    { x: cx - 0.13 * rx, y: noseY },
    { x: cx + 0.13 * rx, y: noseY },
    { x: cx - 0.07 * rx, y: noseY + 0.05 * ry },
    { x: cx + 0.07 * rx, y: noseY + 0.05 * ry },
  ].map((p) => ({ ...p, z: 0 }));
  const near = (p: Point, list: Point[], d: number) =>
    list.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < d);
  const featurePts = [
    ...eyeL,
    ...eyeR,
    ...ell(cx - 0.4 * rx, eyeY, 0.25 * rx, 0.1 * ry, 10, 0.3),
    ...ell(cx + 0.4 * rx, eyeY, 0.25 * rx, 0.1 * ry, 10, 0.3),
    ...lips,
    ...ell(cx, lipY, 0.5 * rx, 0.14 * ry, 12, 0.25),
    ...browL,
    ...browR,
    ...nose,
  ];
  const pts: MeshPoint[] = contour.slice();
  const rings: [number, number][] = [
    [0.9, 36],
    [0.79, 32],
    [0.68, 28],
    [0.57, 24],
    [0.46, 20],
    [0.35, 16],
    [0.24, 12],
    [0.13, 7],
  ];
  rings.forEach(([k, n], r) => {
    for (let i = 0; i < n; i++) {
      const p = contourAt(((i + (r % 2) * 0.5) / n) * Math.PI * 2, k, 0.04 * ry * (1 - k));
      p.x += (rnd() - 0.5) * 0.006;
      p.y += (rnd() - 0.5) * 0.006;
      if (!near(p, featurePts, 0.022)) pts.push(p);
    }
  });
  pts.push(...featurePts);
  for (const p of pts) {
    const u = (p.x - cx) / rx;
    const v = (p.y - cy) / ry;
    p.z =
      Math.sqrt(Math.max(0, 1 - u * u * 0.85 - v * v * 0.5)) * rx * 0.95 +
      0.25 * rx * Math.exp(-((u / 0.12) ** 2) - ((v - 0.05) / 0.35) ** 2);
  }
  const holes = [eyeL, eyeR, lips];
  const tris = delaunay(pts).filter(([a, b, c]) => {
    const m = {
      x: (pts[a]!.x + pts[b]!.x + pts[c]!.x) / 3,
      y: (pts[a]!.y + pts[b]!.y + pts[c]!.y) / 3,
    };
    return pointInPolygon(m, contour) && !holes.some((h) => pointInPolygon(m, h));
  });
  const edgeSet = new Map<number, [number, number]>();
  for (const [a, b, c] of tris) {
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const k = u < v ? u * 4096 + v : v * 4096 + u;
      if (!edgeSet.has(k)) edgeSet.set(k, [Math.min(u, v), Math.max(u, v)]);
    }
  }
  const cheek = (sx: number) =>
    ell(cx + sx * 0.44 * rx, cy + 0.15 * ry, 0.15 * rx, 0.11 * ry, 7, 0.2);
  const fBot = cy - 0.28 * ry;
  const hairline = cy - 0.8 * ry;
  const fTop = (fBot + hairline) / 2;
  const forehead = [-0.4, -0.2, 0, 0.2, 0.4]
    .map((u) => ({ x: cx + u * rx, y: fBot - (0.04 - Math.abs(u) * 0.06) * ry }))
    .concat(
      [0.36, 0.18, 0, -0.18, -0.36].map((u) => ({
        x: cx + u * rx,
        y: fTop + Math.abs(u) * 0.08 * ry,
      })),
    );
  return {
    aspect,
    cx,
    cy,
    rx,
    ry,
    points: pts,
    edges: [...edgeSet.values()],
    contour,
    features: { eyeL, eyeR, lips, browL, browR },
    regions: { rightCheek: cheek(-1), leftCheek: cheek(1), forehead },
    hairline,
  };
}

/**
 * Each edge's reveal key, 0 (top) … 1 (bottom): the prototype's "scan" order (by the edge's mean
 * y), so the mesh draws in from the top as the scan line moves down.
 */
export function edgeRevealKeys(face: Pick<MannequinFace, "points" | "edges">): number[] {
  const keys = face.edges.map(([a, b]) => (face.points[a]!.y + face.points[b]!.y) / 2);
  const lo = Math.min(...keys);
  const hi = Math.max(...keys);
  return keys.map((k) => (k - lo) / (hi - lo || 1));
}

/**
 * Opacity of an edge while the mesh draws in (prototype ScanStage): an edge fades in over a band
 * of the progress just after its reveal key. `progress` 0 … 1.
 */
export const REVEAL_BAND = 0.12;
export function edgeAlpha(progress: number, key: number): number {
  return Math.min(1, Math.max(0, (progress * (1 + REVEAL_BAND) - key) / REVEAL_BAND));
}
