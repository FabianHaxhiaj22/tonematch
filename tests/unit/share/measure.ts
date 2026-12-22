/**
 * A conservative stand-in for canvas text measurement: per-character widths a little above
 * Libre Caslon Text's and Hanken Grotesk's real
 * ones (measured in Chromium), so text that fits here fits on the real card.
 */
import type { FontSpec, Measure } from "@/lib/share";

const WIDTHS = {
  display: { upper: 0.77, lower: 0.56, digit: 0.58, space: 0.28, other: 0.55 },
  body: { upper: 0.7, lower: 0.57, digit: 0.58, space: 0.28, other: 0.6 },
} as const;

/** Extra width for weight 500 over 400. */
const MEDIUM_FACTOR = 1.04;

function charEm(ch: string, family: FontSpec["family"]): number {
  const w = WIDTHS[family];
  if (ch === " ") return w.space;
  if (/\d/.test(ch)) return w.digit;
  if (ch !== ch.toLowerCase()) return w.upper;
  if (ch !== ch.toUpperCase()) return w.lower;
  return w.other;
}

export const conservativeMeasure: Measure = (text, font) => {
  const chars = [...text];
  const em = chars.reduce((sum, ch) => sum + charEm(ch, font.family), 0);
  const weight = font.weight === 500 ? MEDIUM_FACTOR : 1;
  return em * font.size * weight + font.tracking * font.size * Math.max(0, chars.length - 1);
};
