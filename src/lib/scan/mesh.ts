/**
 * The face mesh drawn over the user's photo (M7.5b): unique lines from MediaPipe's tessellation,
 * the order they draw in (top to bottom), and how many show at a given progress. Pure.
 */
import { MESH_ALPHA_BUCKETS } from "./config";

/** A connection as MediaPipe lists it (FaceLandmarker.FACE_LANDMARKS_TESSELATION). */
export type Connection = { start: number; end: number };

/**
 * The tessellation lists each triangle's sides, so most lines appear twice (once per triangle).
 * Returns each line once, as a flat [a0, b0, a1, b1, …] array with a < b, in first-seen order.
 */
export function uniqueEdges(connections: readonly Connection[]): Uint16Array {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const { start, end } of connections) {
    if (start === end) continue;
    const a = Math.min(start, end);
    const b = Math.max(start, end);
    const key = a * 65_536 + b;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(a, b);
  }
  return Uint16Array.from(out);
}

/**
 * Edge indices (into `edges` pairs) sorted top to bottom by their higher end, so the mesh draws in
 * behind a scan line moving down. `points` is the flat [x0, y0, x1, y1, …] array.
 */
export function edgeRevealOrder(points: Float32Array, edges: Uint16Array): Uint32Array {
  const count = edges.length / 2;
  const top = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const ya = points[edges[2 * i]! * 2 + 1]!;
    const yb = points[edges[2 * i + 1]! * 2 + 1]!;
    top[i] = Math.min(ya, yb);
  }
  const order = Array.from({ length: count }, (_, i) => i);
  order.sort((p, q) => top[p]! - top[q]! || p - q);
  return Uint32Array.from(order);
}

/** How many of `total` lines are drawn at progress 0…1 (all of them at 1). */
export function revealCount(total: number, progress: number): number {
  return Math.round(total * Math.min(1, Math.max(0, progress)));
}

/**
 * Which alpha bucket (0 = faintest … MESH_ALPHA_BUCKETS − 1 = brightest) a line at position
 * `rank` of `shown` falls in: the newest lines, just behind the scan line, are the brightest.
 */
export function alphaBucket(rank: number, shown: number, buckets = MESH_ALPHA_BUCKETS): number {
  if (shown <= 0) return 0;
  const t = Math.min(1, Math.max(0, rank / shown));
  return Math.min(buckets - 1, Math.floor(t * buckets));
}
