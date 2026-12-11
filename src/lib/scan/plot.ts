/**
 * The a*b* plot of sampled skin colours (M7.5b): CIELAB a* (red–green) across, b* (yellow–blue)
 * up, with the neutral hue line the undertone is read against. Pure.
 */
import { HUE_NEUTRAL_CENTRE_DEG } from "@/lib/analysis/config";
import type { Lab } from "@/lib/color";
import { AB_PLOT_RANGE } from "./config";
import type { Size } from "./geometry";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A colour's a*, b* → a point in a box of `size` (y down), clamped to the plot window. */
export function plotPoint(lab: Pick<Lab, "a" | "b">, size: Size, range = AB_PLOT_RANGE) {
  const [a0, a1] = range.a;
  const [b0, b1] = range.b;
  return {
    x: ((clamp(lab.a, a0, a1) - a0) / (a1 - a0)) * size.width,
    y: (1 - (clamp(lab.b, b0, b1) - b0) / (b1 - b0)) * size.height,
  };
}

/**
 * The neutral hue line from the a*b* origin out to the window's edge, at
 * HUE_NEUTRAL_CENTRE_DEG: points above it read warmer (more yellow), below it cooler (pinker).
 */
export function neutralLine(size: Size, range = AB_PLOT_RANGE) {
  const rad = (HUE_NEUTRAL_CENTRE_DEG * Math.PI) / 180;
  const [, a1] = range.a;
  const [, b1] = range.b;
  // Reach whichever window edge comes first along the line.
  const t = Math.min(a1 / Math.cos(rad), b1 / Math.sin(rad));
  return {
    from: plotPoint({ a: 0, b: 0 }, size, range),
    to: plotPoint({ a: t * Math.cos(rad), b: t * Math.sin(rad) }, size, range),
  };
}
