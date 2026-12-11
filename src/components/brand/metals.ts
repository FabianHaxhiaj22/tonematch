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

/**
 * Gold and silver for the refine screen's "Which looks better next to your face?" cards (M7.5,
 * from prototype C): a ring drawn next to the user's skin. Illustration only, like the logo; the
 * results page's metal swatches always come from metals.json.
 */
export const ART_GOLD_STOPS: GradientStops = [
  [0, "#8f6a2a"],
  [0.4, "#d9b45e"],
  [0.5, "#f6e7b8"],
  [0.65, "#c99b45"],
  [1, "#7d5a22"],
];
export const ART_SILVER_STOPS: GradientStops = [
  [0, "#7d7f82"],
  [0.4, "#cfd1d3"],
  [0.52, "#ffffff"],
  [0.7, "#b6b8bb"],
  [1, "#6e7073"],
];

/** Highlight at the top of a filled pearl on the progress chain; it then runs to the gold tokens. */
export const PEARL_HIGHLIGHT = "#fffaf0";
