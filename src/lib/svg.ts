/** Decimals kept in any number written into SVG markup. */
export const SVG_DECIMALS = 3;

/**
 * Rounds a computed SVG coordinate. Server and browser can differ in the last digit of sin, cos
 * and similar, which React reports as a hydration mismatch; three decimals are far finer than a
 * pixel yet identical on both sides. Never returns -0 (it prints as "0" on one side only).
 */
export function round(n: number, decimals: number = SVG_DECIMALS): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f + 0;
}
