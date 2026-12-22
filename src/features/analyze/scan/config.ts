/**
 * Drawing colours for the scan overlay on /analyze (M7.5b). Illustration colours drawn over the
 * user's photo (never data colours): white, as in the redesign, which keeps colour for the skin
 * and the jewellery.
 */

/** Mesh line colour (r, g, b); its alpha comes from MESH_ALPHAS. */
export const MESH_RGB = "255, 255, 255";

/** Alpha per mesh bucket, faintest (oldest lines) → brightest (just behind the scan line). */
export const MESH_ALPHAS = [0.5, 0.6, 0.75, 0.95] as const;

/** Final alpha of the whole mesh once drawn, so the regions stand out above it. */
export const MESH_SETTLED_ALPHA = 0.6;

/** Region outline and fill (fill alpha is scaled by the reveal). */
export const REGION_STROKE = "rgba(255, 255, 255, 0.95)";
export const REGION_FILL_RGB = "255, 255, 255";
export const REGION_FILL_ALPHA = 0.22;

/** The scan line while the mesh draws in. */
export const SCAN_LINE = "rgba(255, 255, 255, 0.95)";

/** Line widths in CSS px. */
export const MESH_LINE_PX = 0.9;
export const REGION_LINE_PX = 1.5;
export const SCAN_LINE_PX = 1.5;
