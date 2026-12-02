/**
 * Glossy metal spheres (M7.5, D-043; the look of prototype C's tray). The sphere's colour is the
 * metal's **data swatch** from metals.json (DESIGN rule: recommendation colours come from the data,
 * never from illustration gradients); the polish is translucent white and black drawn on top, the
 * same in both themes. Pure: returns CSS strings.
 */

/** The highlight: where the light hits (fractions of the sphere), its strength and its size. */
export const SPHERE_HIGHLIGHT = { x: 35, y: 30, alpha: 0.75, size: 42 } as const;
/** The diagonal polish band (like polished metal reflecting a window), and its strength. */
export const SPHERE_BAND = { angle: 135, alpha: 0.5, edgeShade: 0.28 } as const;
/** The shadowed lower edge. */
export const SPHERE_SHADE = { angle: 160, alpha: 0.22, from: 55 } as const;

/** The base colour: the swatch, or a smooth blend of its stops (mixed metals). */
export function sphereBase(swatch: readonly string[]): string {
  if (swatch.length === 0) throw new Error("sphereBase: empty swatch");
  if (swatch.length === 1) return swatch[0]!;
  return `linear-gradient(${SPHERE_BAND.angle}deg, ${swatch.join(", ")})`;
}

/** The full CSS `background` for a sphere: polish layers over the data colour. */
export function sphereBackground(swatch: readonly string[]): string {
  const h = SPHERE_HIGHLIGHT;
  const b = SPHERE_BAND;
  const s = SPHERE_SHADE;
  const layers = [
    `radial-gradient(circle at ${h.x}% ${h.y}%, rgb(255 255 255 / ${h.alpha}), rgb(255 255 255 / 0) ${h.size}%)`,
    `linear-gradient(${s.angle}deg, rgb(0 0 0 / 0) ${s.from}%, rgb(0 0 0 / ${s.alpha}))`,
    `linear-gradient(${b.angle}deg, rgb(0 0 0 / ${b.edgeShade}) 0%, rgb(255 255 255 / 0) 35%, rgb(255 255 255 / ${b.alpha}) 50%, rgb(255 255 255 / 0) 65%, rgb(0 0 0 / ${b.edgeShade}) 100%)`,
  ];
  const base = sphereBase(swatch);
  // A plain colour must be the last layer's colour; a gradient is an image layer.
  return swatch.length === 1 ? `${layers.join(", ")}, ${base}` : [...layers, base].join(", ");
}
