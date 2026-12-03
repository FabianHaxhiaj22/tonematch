/**
 * Share card (M6c): sizes, palette and layout measurements. The card is drawn in the browser on
 * a canvas (SPEC §3, §4: never on a server) from the result's numbers and strings only.
 * All lengths are canvas pixels.
 */

export const CARD_SIZES = {
  /** Phone stories (9:16). */
  story: { width: 1080, height: 1920 },
  /** Feeds and messages (1:1). */
  square: { width: 1080, height: 1080 },
} as const;

export type CardSize = keyof typeof CARD_SIZES;
export const CARD_SIZE_IDS = Object.keys(CARD_SIZES) as CardSize[];

/** File names offered for download, per size. */
export const CARD_FILE_NAMES: Record<CardSize, string> = {
  story: "tonematch-result-story.png",
  square: "tonematch-result-square.png",
};

/**
 * The light Atelier palette (DESIGN.md), copied from the light tokens in src/app/globals.css
 * (a unit test checks they still match). The card is light-themed only (owners, M6c plan), so it
 * looks the same whichever theme it was made in.
 */
export const CARD_PALETTE = {
  bg: "#f8f4ee",
  ink: "#1e1a17",
  muted: "#5f554c",
  line: "#dccfbd",
  accent: "#7e5f26",
  goldA: "#b8924a",
  goldB: "#ecd9a8",
} as const;

export type CardColor = keyof typeof CARD_PALETTE;

/** How many of each the card shows at most (the page shows them all). */
export const CARD_MAX_METALS = 3;
export const CARD_MAX_GEMS = 6;

/** Letter spacing of eyebrows, as a fraction of the font size (DESIGN.md: 0.22 em). */
export const EYEBROW_TRACKING_EM = 0.22;

/**
 * Text boxes for overlap checks: the line's top is this fraction of the font size above the
 * baseline, its bottom this fraction below (covers Cormorant's and Jost's ascenders and
 * descenders, accents on capitals included).
 */
export const TEXT_ASCENT_EM = 0.95;
export const TEXT_DESCENT_EM = 0.3;

/** Line height for wrapped text, as a multiple of the font size. */
export const LINE_HEIGHT_EM = 1.15;

/** When a text doesn't fit its lines, its font shrinks by this factor until it does (or reaches its minimum). */
export const FONT_SHRINK_STEP = 0.92;

/**
 * Left-over height is spread over the section gaps (a short result shouldn't leave an empty band
 * at the bottom), up to this multiple of `sectionGap` extra per gap.
 */
export const FLEX_GAP_MAX_SCALE = 1.5;

/** Smallest size a one- or two-line label (names, notes) may shrink to, as a fraction of its size. */
export const LABEL_MIN_SCALE = 0.8;

/** Lines allowed for: the skin label and its note, a metal name, a gemstone name, the disclaimer. */
export const SKIN_TEXT_MAX_LINES = 2;
export const METAL_NAME_MAX_LINES = 2;
export const GEM_NAME_MAX_LINES = 2;
export const DISCLAIMER_MAX_LINES = 3;

/** Logo: two interlocking rings, skin (ink) meets metal (gold), as in Logo.tsx (viewBox 40 × 26). */
export const LOGO = {
  /** Ring radius. */
  r: 26,
  /** Horizontal distance between the ring centres (Logo.tsx: 14 of 40 units at r 10). */
  gap: 36,
  inkWidth: 3.6,
  goldWidth: 6,
  /** Space between the rings and the name. */
  textGap: 22,
} as const;

/** Measurements of one card size. Font sizes are the starting sizes; long text shrinks to `min`. */
export type CardLayoutConfig = {
  /** Outer margin on all sides. */
  margin: number;
  /** Width of the left column, for the two-column square card (the story uses one column). */
  columnWidth: number | null;
  /** Gap between the two columns of the square card. */
  columnGap: number;
  brandSize: number;
  eyebrowSize: number;
  title: { size: number; min: number; maxLines: number };
  subtitle: { size: number; min: number; maxLines: number };
  /** The uncertain reading ("Undertone reading: …") is set in the body font. */
  reading: { size: number; min: number; maxLines: number };
  skinRadius: number;
  skinLabelSize: number;
  skinApproxSize: number;
  metalRadius: number;
  /** How far the metal circle overlaps the skin circle in a swatch pair. */
  metalOverlap: number;
  metalNameSize: number;
  metalRowGap: number;
  gemRadius: number;
  gemNameSize: number;
  gemColumns: number;
  gemRowGap: number;
  confidenceValueSize: number;
  barHeight: number;
  disclaimerSize: number;
  /** Vertical space between sections. */
  sectionGap: number;
  /** Space between an eyebrow and what follows it. */
  eyebrowGap: number;
  /** Small space between related lines (title and subtitle, a label and its note). */
  lineGap: number;
  /** Space between a swatch and its text. */
  labelGap: number;
  /** Padding between the skin swatch's hairline frame and the colour (as on the page). */
  skinFramePad: number;
  /** Width of the skin swatch's hairline frame. */
  frameWidth: number;
  /** Width of the background-coloured ring separating the two circles of a swatch pair. */
  pairRing: number;
  /** Space between a gemstone and its name. */
  gemNameGap: number;
  /** Horizontal padding inside each gemstone's cell. */
  gemCellPad: number;
  /** Space between the confidence value and its bar. */
  barGap: number;
  /** Width of the hairline rules. */
  ruleWidth: number;
};

export const CARD_LAYOUTS: Record<CardSize, CardLayoutConfig> = {
  story: {
    margin: 80,
    columnWidth: null,
    columnGap: 0,
    brandSize: 44,
    eyebrowSize: 26,
    title: { size: 116, min: 72, maxLines: 2 },
    subtitle: { size: 60, min: 40, maxLines: 2 },
    reading: { size: 36, min: 28, maxLines: 3 },
    skinRadius: 72,
    skinLabelSize: 36,
    skinApproxSize: 28,
    metalRadius: 34,
    metalOverlap: 22,
    metalNameSize: 46,
    metalRowGap: 20,
    gemRadius: 44,
    gemNameSize: 34,
    gemColumns: 3,
    gemRowGap: 28,
    confidenceValueSize: 64,
    barHeight: 6,
    disclaimerSize: 28,
    sectionGap: 48,
    eyebrowGap: 24,
    lineGap: 12,
    labelGap: 32,
    skinFramePad: 8,
    frameWidth: 2,
    pairRing: 5,
    gemNameGap: 14,
    gemCellPad: 8,
    barGap: 22,
    ruleWidth: 2,
  },
  square: {
    margin: 72,
    columnWidth: 456,
    columnGap: 64,
    brandSize: 36,
    eyebrowSize: 20,
    // Three lines, not a smaller font, for the longest plain undertone ("Neutral undertone,
    // leaning cool"; sq "Nënton neutral, me prirje të ngrohtë") in the 456 px column (owners, M7.5).
    title: { size: 88, min: 52, maxLines: 3 },
    subtitle: { size: 48, min: 32, maxLines: 2 },
    reading: { size: 26, min: 22, maxLines: 3 },
    skinRadius: 54,
    skinLabelSize: 26,
    skinApproxSize: 22,
    metalRadius: 30,
    metalOverlap: 20,
    metalNameSize: 36,
    metalRowGap: 18,
    gemRadius: 30,
    gemNameSize: 26,
    gemColumns: 3,
    gemRowGap: 24,
    confidenceValueSize: 56,
    barHeight: 5,
    disclaimerSize: 22,
    sectionGap: 44,
    eyebrowGap: 20,
    lineGap: 8,
    labelGap: 22,
    skinFramePad: 6,
    frameWidth: 2,
    pairRing: 4,
    gemNameGap: 10,
    gemCellPad: 6,
    barGap: 16,
    ruleWidth: 2,
  },
};
