/**
 * The guide's metal bars (redesign milestone 6): each metal's affinity for the three undertone
 * columns of src/data/metals.json, which the recommendation engine itself blends into scores.
 */
export const UNDERTONE_COLUMNS = ["cool", "neutral", "warm"] as const;
export type UndertoneColumn = (typeof UNDERTONE_COLUMNS)[number];

type MetalAffinity = {
  id: string;
  order: number;
  affinity: Readonly<Record<UndertoneColumn, number>>;
};

const byOrder = <T extends { order: number }>(list: readonly T[]) =>
  [...list].sort((a, b) => a.order - b.order);

/** Every metal's affinity for one undertone, as a whole percentage, in display order. */
export function affinityBars(metals: readonly MetalAffinity[], column: UndertoneColumn) {
  return byOrder(metals).map((m) => ({ id: m.id, percent: Math.round(m.affinity[column] * 100) }));
}

/** The `count` metals with the highest affinity for an undertone (ties keep display order). */
export function topMetals(
  metals: readonly MetalAffinity[],
  column: UndertoneColumn,
  count: number,
): string[] {
  return byOrder(metals)
    .sort((a, b) => b.affinity[column] - a.affinity[column])
    .slice(0, count)
    .map((m) => m.id);
}
