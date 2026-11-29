/**
 * Share card drawing settings (M6c). Layout numbers are in src/lib/share/config.ts.
 */

/**
 * CSS variables holding the font families that next/font sets on <html> (src/app/fonts.ts).
 * Read at draw time, so the canvas uses the same self-hosted fonts as the page.
 */
export const FONT_VARIABLES = { display: "--font-cormorant", body: "--font-jost" } as const;

/** Used if a variable is missing (it never is on the real page; tests run without fonts). */
export const FONT_FALLBACKS = { display: "serif", body: "sans-serif" } as const;

/**
 * Faces to load before measuring and drawing, as CSS font shorthands without the family
 * (`document.fonts.load` only fetches the faces it is asked for).
 */
export const FONT_FACES = {
  display: ["400 48px", "500 48px", "italic 400 48px"],
  body: ["400 24px", "500 24px"],
} as const;

/**
 * The metal swatches' sheen, the canvas version of `SHEEN` in src/features/results/Swatches.tsx:
 * a white highlight up and left, a soft shade down and right. Centres are fractions of the
 * swatch's box; radii are fractions of the circle's radius (CSS sizes them to the box's far
 * corner: 52% and 55% of it come to about these).
 */
export const SHEEN = {
  light: { cx: 0.32, cy: 0.28, radius: 1.03, color: "255,255,255", alpha: 0.65 },
  shade: { cx: 0.7, cy: 0.78, radius: 1.15, color: "0,0,0", alpha: 0.18 },
} as const;

export const PNG_TYPE = "image/png";
