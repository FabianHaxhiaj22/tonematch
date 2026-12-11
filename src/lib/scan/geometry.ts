/**
 * Numbers for the scan overlay (M7.5b, D-043): fitting the photo into its frame, and packing
 * landmarks and region outlines into flat arrays for the worker message. Pure.
 */
import type { RegionName } from "@/lib/analysis/config";
import type { Point } from "@/lib/analysis/geometry";
import { REGION_NAMES } from "@/lib/analysis/regions";

export type Size = { width: number; height: number };
export type Rect = { x: number; y: number; width: number; height: number };

/**
 * Where content of `content` size lands inside `box` with `object-fit: contain` (centred,
 * letterboxed). An empty box or content gives an empty rect at the box's centre.
 */
export function fitContain(box: Size, content: Size): Rect {
  if (box.width <= 0 || box.height <= 0 || content.width <= 0 || content.height <= 0) {
    return { x: box.width / 2, y: box.height / 2, width: 0, height: 0 };
  }
  const scale = Math.min(box.width / content.width, box.height / content.height);
  const width = content.width * scale;
  const height = content.height * scale;
  return { x: (box.width - width) / 2, y: (box.height - height) / 2, width, height };
}

/**
 * What the worker posts once the face is found (the `scan` message): positions only, as
 * fractions of the analysed photo, never pixels. Flat [x0, y0, x1, y1, …] arrays so they can be
 * transferred, not copied.
 */
export type ScanGeometry = {
  /** Size the photo was analysed at (after orientation and downscaling). */
  width: number;
  height: number;
  /** The 478 landmarks, x and y in 0…1. */
  points: Float32Array;
  /** Unique mesh lines, as pairs of point indices. */
  edges: Uint16Array;
  /** The sampled regions' outlines after clipping, in 0…1 (an empty array if clipped away). */
  regions: Record<RegionName, Float32Array>;
};

/** Normalised landmarks → the flat array. */
export function packPoints(landmarks: readonly { x: number; y: number }[]): Float32Array {
  const out = new Float32Array(landmarks.length * 2);
  landmarks.forEach((p, i) => {
    out[2 * i] = p.x;
    out[2 * i + 1] = p.y;
  });
  return out;
}

/** Region polygons in pixels → flat arrays in 0…1 of the photo. */
export function packRegions(
  regions: Record<RegionName, readonly Point[]>,
  size: Size,
): Record<RegionName, Float32Array> {
  const out = {} as Record<RegionName, Float32Array>;
  for (const name of REGION_NAMES) {
    const poly = regions[name];
    const flat = new Float32Array(poly.length * 2);
    poly.forEach((p, i) => {
      flat[2 * i] = p.x / size.width;
      flat[2 * i + 1] = p.y / size.height;
    });
    out[name] = flat;
  }
  return out;
}

/** Every buffer of a geometry, for `postMessage(…, transfer)`. */
export function geometryBuffers(g: ScanGeometry): ArrayBuffer[] {
  return [g.points, g.edges, ...REGION_NAMES.map((n) => g.regions[n])].map(
    (a) => a.buffer as ArrayBuffer,
  );
}
