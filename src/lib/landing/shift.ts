/**
 * The colour-shift section (redesign milestone 3): scroll progress 0–1 → the background between
 * the six depth tones, the nearest tone's index, and a text colour that stays readable on it.
 */
import { contrastRatio, hexToRgb, rgbToHex } from "@/lib/color";
import { DEPTH_TONES, SHIFT_TEXT_INK, SHIFT_TEXT_WHITE } from "./config";

/** Blend of two #rrggbb colours: `t` 0 gives `a`, 1 gives `b`. */
export function mixHex(a: string, b: string, t: number): string {
  const from = hexToRgb(a);
  const to = hexToRgb(b);
  const at = (x: number, y: number) => Math.round(x + (y - x) * t);
  return rgbToHex({ r: at(from.r, to.r), g: at(from.g, to.g), b: at(from.b, to.b) });
}

export type Shift = {
  hex: string;
  /** Index into DEPTH_TONES of the nearest tone. */
  index: number;
  /** The text colour with the better contrast on `hex`. */
  text: string;
};

export function shiftAt(progress: number): Shift {
  const last = DEPTH_TONES.length - 1;
  const f = Math.min(1, Math.max(0, progress)) * last;
  const lower = Math.min(Math.floor(f), last - 1);
  const hex = mixHex(DEPTH_TONES[lower]!.hex, DEPTH_TONES[lower + 1]!.hex, f - lower);
  const text =
    contrastRatio(SHIFT_TEXT_WHITE, hex) > contrastRatio(SHIFT_TEXT_INK, hex)
      ? SHIFT_TEXT_WHITE
      : SHIFT_TEXT_INK;
  return { hex, index: Math.round(f), text };
}
