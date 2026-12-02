/**
 * Face-mesh topology helpers (M7.5, D-043): turn MediaPipe's landmark connections into what a
 * drawing needs (unique edges, ordered contours, eyelid lines, iris points). Pure. Used by
 * scripts/build-face-mesh.ts for the landing art, and by the scan panel in M7.5b.
 */
import type { Point } from "@/lib/analysis/geometry";
import { signedArea } from "@/lib/analysis/geometry";

export type Connection = { start: number; end: number };
export type Edge = readonly [number, number];

/** Unique undirected edges (each shared triangle side once), as [low, high], sorted. */
export function uniqueEdges(connections: readonly Connection[]): Edge[] {
  const seen = new Set<string>();
  const out: Edge[] = [];
  for (const { start, end } of connections) {
    if (start === end) continue;
    const a = Math.min(start, end);
    const b = Math.max(start, end);
    const key = `${a}-${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([a, b]);
  }
  return out.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}

/**
 * Split connections into connected paths. Each path lists its points in order; `closed` when it
 * is a ring (every point has two neighbours). Assumes contours, i.e. no point has more than two
 * neighbours (true for MediaPipe's eye, brow, lip, iris and oval contours).
 */
export function paths(connections: readonly Connection[]): { points: number[]; closed: boolean }[] {
  const nb = new Map<number, number[]>();
  const link = (a: number, b: number) => nb.set(a, [...(nb.get(a) ?? []), b]);
  for (const { start, end } of uniqueEdges(connections).map(([a, b]) => ({ start: a, end: b }))) {
    link(start, end);
    link(end, start);
  }
  for (const [p, list] of nb) {
    if (list.length > 2) throw new Error(`paths: point ${p} has ${list.length} neighbours`);
  }
  const visited = new Set<number>();
  const out: { points: number[]; closed: boolean }[] = [];
  // Open paths first (start at an end point), then rings.
  const starts = [...nb.keys()].sort((a, b) => nb.get(a)!.length - nb.get(b)!.length || a - b);
  for (const first of starts) {
    if (visited.has(first)) continue;
    const pts = [first];
    visited.add(first);
    let prev = -1;
    let cur = first;
    for (;;) {
      const next = nb.get(cur)!.find((n) => n !== prev && !visited.has(n));
      if (next === undefined) break;
      pts.push(next);
      visited.add(next);
      prev = cur;
      cur = next;
    }
    out.push({ points: pts, closed: nb.get(first)!.length === 2 && nb.get(cur)!.includes(first) });
  }
  return out;
}

/** The ring of a contour with the largest area (e.g. the outer lip line, not the inner one). */
export function outerRing(connections: readonly Connection[], points: readonly Point[]): number[] {
  const rings = paths(connections).filter((p) => p.closed);
  if (rings.length === 0) throw new Error("outerRing: no closed ring");
  const area = (r: number[]) => Math.abs(signedArea(r.map((i) => points[i]!)));
  return rings.reduce((a, b) => (area(b.points) > area(a.points) ? b : a)).points;
}

/**
 * Split an eye ring at its two corners (leftmost and rightmost points) into the upper and lower
 * lid, each ordered left → right. Image coordinates: y grows downwards, so the lower lid is the
 * half with the larger mean y.
 */
export function eyelids(ring: readonly number[], points: readonly Point[]) {
  const x = (i: number) => points[i]!.x;
  const left = ring.reduce((a, b) => (x(b) < x(a) ? b : a));
  const right = ring.reduce((a, b) => (x(b) > x(a) ? b : a));
  const from = ring.indexOf(left);
  const rotated = [...ring.slice(from), ...ring.slice(0, from)];
  const cut = rotated.indexOf(right);
  const a = rotated.slice(0, cut + 1);
  const b = [right, ...rotated.slice(cut + 1), left].reverse();
  const meanY = (s: number[]) => s.reduce((t, i) => t + points[i]!.y, 0) / s.length;
  return meanY(a) > meanY(b) ? { upper: b, lower: a } : { upper: a, lower: b };
}

/**
 * MediaPipe's iris points for one eye: its centre, then four points around it (right, top,
 * left, bottom in image coordinates), `radius` away. The canonical mesh has no iris; the
 * landmarker adds these ten (468–477), so a drawing of the full 478-point set needs them.
 */
export function irisPoints(eyeRing: readonly number[], points: readonly Point[], radius: number) {
  const n = eyeRing.length;
  const c = eyeRing.reduce((s, i) => ({ x: s.x + points[i]!.x / n, y: s.y + points[i]!.y / n }), {
    x: 0,
    y: 0,
  });
  return [
    c,
    { x: c.x + radius, y: c.y },
    { x: c.x, y: c.y - radius },
    { x: c.x - radius, y: c.y },
    { x: c.x, y: c.y + radius },
  ];
}
