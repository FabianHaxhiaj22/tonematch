/**
 * Paper or background? (D-046). Grows the region of similar colour around a tapped spot and says
 * which edges of the photo it reaches, so calibratePhoto can refuse a tap on the wall behind the
 * head, which passes the colour checks of measureWhitePatch. Pure; runs in the worker.
 */
import { srgbToLab, type Lab } from "@/lib/color";
import {
  PAPER_REGION_GRID_LONG_SIDE,
  PAPER_REGION_SEED_DELTA_E,
  PAPER_REGION_STEP_DELTA_E,
} from "./config";
import type { RgbaImage } from "./image";

export type RegionEdges = { top: boolean; bottom: boolean; left: boolean; right: boolean };

export type SimilarRegion = {
  /** Which edges of the photo the region reaches. */
  edges: RegionEdges;
  /** Its share of the photo (0–1), for tests and tuning. */
  area: number;
};

const deltaE = (p: Lab, q: Lab) => Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);

/**
 * The region of cells connected to the one containing pixel (x, y), where each cell is within
 * PAPER_REGION_SEED_DELTA_E of the tapped cell and PAPER_REGION_STEP_DELTA_E of its neighbour.
 * Cells are blocks of pixels, averaged, on a grid whose long side has PAPER_REGION_GRID_LONG_SIDE
 * cells (pixels at the right and bottom that don't fill a whole block are left out).
 */
export function similarRegion(img: RgbaImage, x: number, y: number): SimilarRegion {
  const block = Math.max(
    1,
    Math.ceil(Math.max(img.width, img.height) / PAPER_REGION_GRID_LONG_SIDE),
  );
  const cols = Math.max(1, Math.floor(img.width / block));
  const rows = Math.max(1, Math.floor(img.height / block));
  const labs = new Map<number, Lab>();
  const cellLab = (cell: number): Lab => {
    const known = labs.get(cell);
    if (known) return known;
    const cx = cell % cols;
    const cy = Math.floor(cell / cols);
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let py = cy * block; py < Math.min(img.height, (cy + 1) * block); py++) {
      for (let px = cx * block; px < Math.min(img.width, (cx + 1) * block); px++) {
        const o = (py * img.width + px) * 4;
        r += img.data[o]!;
        g += img.data[o + 1]!;
        b += img.data[o + 2]!;
        n++;
      }
    }
    const lab = srgbToLab({ r: r / n, g: g / n, b: b / n });
    labs.set(cell, lab);
    return lab;
  };

  const start =
    Math.min(rows - 1, Math.floor(y / block)) * cols + Math.min(cols - 1, Math.floor(x / block));
  const seed = cellLab(start);
  const inRegion = new Uint8Array(cols * rows);
  inRegion[start] = 1;
  const stack = [start];
  const edges: RegionEdges = { top: false, bottom: false, left: false, right: false };
  let count = 0;
  while (stack.length > 0) {
    const cell = stack.pop()!;
    count++;
    const cx = cell % cols;
    const cy = Math.floor(cell / cols);
    if (cy === 0) edges.top = true;
    if (cy === rows - 1) edges.bottom = true;
    if (cx === 0) edges.left = true;
    if (cx === cols - 1) edges.right = true;
    const here = cellLab(cell);
    const neighbours = [
      cx > 0 ? cell - 1 : -1,
      cx < cols - 1 ? cell + 1 : -1,
      cy > 0 ? cell - cols : -1,
      cy < rows - 1 ? cell + cols : -1,
    ];
    for (const next of neighbours) {
      if (next < 0 || inRegion[next]) continue;
      const lab = cellLab(next);
      if (
        deltaE(lab, seed) <= PAPER_REGION_SEED_DELTA_E &&
        deltaE(lab, here) <= PAPER_REGION_STEP_DELTA_E
      ) {
        inRegion[next] = 1;
        stack.push(next);
      }
    }
  }
  return { edges, area: count / (cols * rows) };
}

/**
 * The region wraps around the head: it reaches the top edge and both side edges. A sheet held in
 * a selfie can't, without covering the face; the wall behind the head usually does.
 */
export function looksLikeBackground({ edges }: SimilarRegion): boolean {
  return edges.top && edges.left && edges.right;
}
