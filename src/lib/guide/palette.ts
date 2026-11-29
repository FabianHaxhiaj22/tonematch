/**
 * Guide page helpers (M6d, D-041). Pure functions over the recommendation data, so the guide
 * always shows what the data says and never keeps its own copy of it.
 */
import type { Affinity } from "@/lib/recommend/schema";

export type Palette = "warm" | "cool" | "balanced";

/**
 * Which palette a gemstone (or metal) belongs to, from its affinity scores: the undertone column
 * it scores higher in, or "balanced" when warm and cool score the same.
 */
export function paletteOf(affinity: Affinity): Palette {
  if (affinity.warm > affinity.cool) return "warm";
  if (affinity.cool > affinity.warm) return "cool";
  return "balanced";
}

/**
 * The depth labels with the MST range each one covers, from the depth table (lightest first),
 * e.g. very-light → 1–2, medium → 5–5. Consecutive rows with the same label form one band.
 */
export function depthBands<L extends string>(
  scale: readonly { mst: number; label: L }[],
): { label: L; from: number; to: number }[] {
  const bands: { label: L; from: number; to: number }[] = [];
  for (const row of scale) {
    const last = bands[bands.length - 1];
    if (last && last.label === row.label) last.to = row.mst;
    else bands.push({ label: row.label, from: row.mst, to: row.mst });
  }
  return bands;
}

/** Palette display order on the guide. */
export const PALETTE_ORDER: readonly Palette[] = ["warm", "cool", "balanced"];

/**
 * Items grouped by palette, in `PALETTE_ORDER`, each group sorted by the data's `order`. Empty
 * groups are left out.
 */
export function groupByPalette<T extends { affinity: Affinity; order: number }>(
  items: readonly T[],
): { palette: Palette; items: T[] }[] {
  return PALETTE_ORDER.map((palette) => ({
    palette,
    items: items.filter((i) => paletteOf(i.affinity) === palette).sort((a, b) => a.order - b.order),
  })).filter((g) => g.items.length > 0);
}
