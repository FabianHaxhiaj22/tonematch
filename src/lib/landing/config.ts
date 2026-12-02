/**
 * Landing demos (M7.5, D-043): the hero case's tone chips and the light table's sliders. Every
 * number used by src/lib/landing lives here (CLAUDE.md rule 8).
 *
 * These colours are **illustrations**, not people or measurements: a simple model of skin-like
 * colours so visitors can see how the app's own rules (depthFromLab, photoUndertoneScore,
 * recommend) respond. A real result always comes from the user's photo and quiz.
 */
import { HUE_NEUTRAL_CENTRE_DEG } from "@/lib/analysis/config";

/** L* at depth 0 (lightest slider end) and how far it falls by depth 1 (deepest). */
export const SKIN_L_LIGHTEST = 76;
export const SKIN_L_RANGE = 50;

/**
 * Chroma C* = base + swing × sin(π × (depth × spread + offset)): skin is least saturated at the
 * light and deep ends and most in the middle. Chosen to stay in typical skin ranges (C* ~13–21)
 * and inside the sRGB gamut at every slider position (tested).
 */
export const SKIN_CHROMA_BASE = 13;
export const SKIN_CHROMA_SWING = 8;
export const SKIN_CHROMA_SPREAD = 0.95;
export const SKIN_CHROMA_OFFSET = 0.05;

/** Hue at undertone 0 is the analysis's own neutral centre; ±1 moves it by this many degrees. */
export const SKIN_HUE_CENTRE_DEG = HUE_NEUTRAL_CENTRE_DEG;
export const SKIN_HUE_SWING_DEG = 15;

/**
 * The demos read the colour as if it were white-paper calibrated (photo cap 1, not 0.6), so the
 * undertone slider spans all five buckets. The page says it's an illustration.
 */
export const DEMO_CALIBRATED = true;

/** Slider ranges (native range inputs): depth 0–100, undertone −100 (cool) … 100 (warm). */
export const DEPTH_SLIDER = { min: 0, max: 100, step: 1, initial: 42 } as const;
export const UNDERTONE_SLIDER = { min: -100, max: 100, step: 1, initial: 35 } as const;

/**
 * The hero case's eight illustrative tone chips, as (depth 0–1, undertone −1…1) positions on the
 * same model. Spread over the depth range and covering all five undertone buckets (tested).
 */
export const TONE_CHIPS: readonly { depth: number; undertone: number }[] = [
  { depth: 0.1, undertone: -0.6 },
  { depth: 0.12, undertone: 0.55 },
  { depth: 0.32, undertone: -0.25 },
  { depth: 0.38, undertone: 0.6 },
  { depth: 0.55, undertone: 0.05 },
  { depth: 0.64, undertone: 0.75 },
  { depth: 0.82, undertone: -0.5 },
  { depth: 0.9, undertone: 0.2 },
];

/** The chip selected on first paint (a warm tone at tan depth). */
export const INITIAL_CHIP = 3;

/** At most this many "best" metals are named in the plain tone sentence. */
export const CAPTION_MAX_METALS = 3;

/** The hero case shows this many pieces, in the top-ranked metals. */
export const CASE_PIECES = 3;

/** The light table's three rings: always these metals, rising into the light when "best". */
export const TABLE_METALS = ["yellow-gold", "rose-gold", "silver"] as const;
