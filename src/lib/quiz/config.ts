/**
 * Refine screen (the quiz) configuration, M7.5 PR 3 (D-043). The answer cards draw small
 * illustrations: the user's sampled skin next to veins, a daylight cast, gold or silver, and white
 * or cream fabric. These values are **illustration colours**, chosen by eye from prototype C
 * (docs/design/m75/c-vitrine.html); they are never data and never shown as a measurement.
 */
import type { Lab } from "@/lib/color";

/**
 * Skin drawn on the cards when there is no analysis yet (the quiz can be answered before the
 * photo). A mid lightness with its hue at the undertone scale's neutral centre (55°, see
 * HUE_NEUTRAL_CENTRE_DEG; atan2(16, 11) ≈ 55.5°), so the placeholder leans neither warm nor cool.
 */
export const FALLBACK_SKIN_LAB: Lab = { L: 62, a: 11, b: 16 };

/** Vein strokes on the wrist, per answer: two lines each, as veins usually show two tints. */
export const VEIN_COLOURS = {
  cool: ["#4f5fae", "#7a58a8"],
  warm: ["#5f7f45", "#7d8640"],
  neutral: ["#4f5fae", "#6a8048"],
} as const;

/**
 * The daylight question shows the skin with a cast added: a shift in CIELAB (ΔL*, Δa*, Δb*).
 * Pink or rosy = more red and a little less yellow; golden or peachy = more yellow; neither =
 * only the small lift in lightness that all three share (daylight reads slightly lighter).
 */
export const CAST_SHIFT = {
  cool: { dL: 2, da: 7, db: -3 },
  warm: { dL: 2, da: 1, db: 8 },
  neutral: { dL: 2, da: 0, db: 0 },
} as const;

/** Fabric swatches for the last question: pure white and off-white / cream. */
export const FABRIC_COLOURS = { white: "#ffffff", cream: "#f1e6cc" } as const;
