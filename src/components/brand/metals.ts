/**
 * Decorative metal gradient for the logo (D-034, docs/DESIGN.md).
 * An illustration colour, not data: the recommendation swatches come from
 * src/data/metals.json. Each list is [offset 0–1, colour] stops for an SVG linearGradient.
 */
export type GradientStops = readonly (readonly [number, string])[];

/** Softer gold for the small logo ring (fewer stops read better at 26 px). */
export const LOGO_GOLD_STOPS: GradientStops = [
  [0, "#9a7430"],
  [0.5, "#e6cb86"],
  [1, "#8a6526"],
];
