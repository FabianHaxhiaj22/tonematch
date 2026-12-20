/**
 * Landing demos (M7.5, D-043): the light table's sliders. Every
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

/** At most this many "best" metals are named in the plain tone sentence. */
export const CAPTION_MAX_METALS = 3;

/** The light table's three rings: always these metals, rising into the light when "best". */
export const TABLE_METALS = ["yellow-gold", "rose-gold", "silver"] as const;

// ─── The hero face card (prototype A's story frame, kept as it is) ─────────────────────────

/**
 * The count the card's counter runs to: the Face Landmarker's points (468 mesh + 10 iris), what
 * the app really places on a photo. The illustration's own mesh is simpler.
 */
export const LANDMARK_COUNT = 478;

/** The mannequin's skin colour: the prototype's illustrative tone on the same colour model. */
export const SCAN_SKIN = { depth: 0.42, undertone: 0.35 } as const;

/** How long the mesh takes to draw in, and the pause before it starts, in ms. */
export const SCAN_DURATION_MS = 2800;
export const SCAN_START_DELAY_MS = 300;

/** Share of the card that must be visible before it plays (phones scroll to it). */
export const SCAN_IN_VIEW_THRESHOLD = 0.35;

/** The faint darkening over the picture while the mesh is shown (prototype step II). */
export const SCAN_DIM = 0.08;

// ─── The landing page's scroll sections (redesign milestone 3) ──────────────────────────────

/**
 * The six depth tones the colour-shift section moves through, lightest to deepest. They are the
 * `--tm-depth-*` tokens in globals.css (a test keeps the two in step).
 */
export const DEPTH_TONES = [
  { depth: "very-light", hex: "#f3d7c2" },
  { depth: "light", hex: "#e3b796" },
  { depth: "medium", hex: "#c08a67" },
  { depth: "tan", hex: "#a06b4a" },
  { depth: "deep", hex: "#7a4a30" },
  { depth: "very-deep", hex: "#4a2c1c" },
] as const;

/** Text colours drawn on the shifting background: whichever reads better is used (pure black and white: the worst mid-tone still reaches 4.5:1). */
export const SHIFT_TEXT_INK = "#000000";
export const SHIFT_TEXT_WHITE = "#ffffff";
