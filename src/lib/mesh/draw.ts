/**
 * SVG path strings for a face mesh (M7.5, D-043). Pure. Coordinates are rounded to whole user
 * units: the landing art uses a large viewBox, so the error stays under half a screen pixel while
 * the server-rendered path stays small.
 */
import type { Point } from "@/lib/analysis/geometry";
import type { Edge } from "./topology";

/** Where the normalised face (x 0–1 across the face width) goes in the drawing. */
export type Placement = { x: number; y: number; scale: number };

const place = (p: Point, at: Placement) =>
  `${Math.round(at.x + p.x * at.scale)} ${Math.round(at.y + p.y * at.scale)}`;

/** Every edge as its own segment: "M x y L x y M …". */
export function edgesPath(points: readonly Point[], edges: readonly Edge[], at: Placement): string {
  return edges.map(([a, b]) => `M${place(points[a]!, at)}L${place(points[b]!, at)}`).join("");
}

/** One polyline (or polygon when `closed`) through the given point indices. */
export function linePath(
  points: readonly Point[],
  indices: readonly number[],
  at: Placement,
  closed = false,
): string {
  if (indices.length === 0) return "";
  const [first, ...rest] = indices;
  return `M${place(points[first!]!, at)}${rest.map((i) => `L${place(points[i]!, at)}`).join("")}${closed ? "Z" : ""}`;
}

/** A polygon given by its own points (e.g. a sampled skin region). */
export function polygonPath(poly: readonly Point[], at: Placement): string {
  if (poly.length === 0) return "";
  const [first, ...rest] = poly;
  return `M${place(first!, at)}${rest.map((p) => `L${place(p, at)}`).join("")}Z`;
}

/** Bounding box of the placed points, in drawing units. */
export function placedBox(points: readonly Point[], at: Placement) {
  const xs = points.map((p) => at.x + p.x * at.scale);
  const ys = points.map((p) => at.y + p.y * at.scale);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}
