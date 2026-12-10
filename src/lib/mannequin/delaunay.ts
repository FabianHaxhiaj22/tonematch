/**
 * Bowyer–Watson Delaunay triangulation (M7.5, ported unchanged from the M7.5 prototype's
 * `TM.delaunay`). Fine for a few hundred points; used once to build the landing mannequin's mesh.
 * Pure.
 */
import type { Point } from "@/lib/analysis/geometry";

/** How far outside the points' bounding box the starting "super triangle" reaches (× its size). */
const SUPER_TRIANGLE_SCALE = 20;

type Circle = { a: number; b: number; c: number; x: number; y: number; r2: number };

/** Triangles as index triples into `pts`. */
export function delaunay(pts: readonly Point[]): [number, number, number][] {
  const n = pts.length;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const d = Math.max(maxX - minX, maxY - minY) * SUPER_TRIANGLE_SCALE;
  const mx = (minX + maxX) / 2;
  const my = (minY + maxY) / 2;
  const P: [number, number][] = pts
    .map((p) => [p.x, p.y] as [number, number])
    .concat([
      [mx - d, my - d],
      [mx, my + d],
      [mx + d, my - d],
    ]);
  const circ = (a: number, b: number, c: number): Circle => {
    const [ax, ay] = P[a]!;
    const [bx, by] = P[b]!;
    const [cx, cy] = P[c]!;
    const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const ux =
      ((ax * ax + ay * ay) * (by - cy) +
        (bx * bx + by * by) * (cy - ay) +
        (cx * cx + cy * cy) * (ay - by)) /
      D;
    const uy =
      ((ax * ax + ay * ay) * (cx - bx) +
        (bx * bx + by * by) * (ax - cx) +
        (cx * cx + cy * cy) * (bx - ax)) /
      D;
    return { a, b, c, x: ux, y: uy, r2: (ax - ux) ** 2 + (ay - uy) ** 2 };
  };
  let tris: Circle[] = [circ(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const [px, py] = P[i]!;
    const bad: Circle[] = [];
    const keep: Circle[] = [];
    for (const t of tris) ((px - t.x) ** 2 + (py - t.y) ** 2 < t.r2 ? bad : keep).push(t);
    const edges = new Map<string, [number, number] | null>();
    for (const t of bad) {
      for (const [u, v] of [
        [t.a, t.b],
        [t.b, t.c],
        [t.c, t.a],
      ] as const) {
        const k = u < v ? `${u},${v}` : `${v},${u}`;
        edges.set(k, edges.has(k) ? null : [u, v]);
      }
    }
    tris = keep;
    for (const e of edges.values()) if (e) tris.push(circ(e[0], e[1], i));
  }
  return tris.filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
}
