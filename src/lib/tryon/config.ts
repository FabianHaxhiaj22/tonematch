/**
 * The try-on board on the results page (M7.5d, D-044): the user's overall skin colour as a large
 * surface, with the metals and gemstones they pick drawn on it side by side.
 */

/** At most this many pieces on the board at once; picking one more drops the oldest. */
export const TRYON_MAX_PIECES = 3;

/** How many metals are on the board when it first appears: the first ones of the top tier. */
export const TRYON_START_PIECES = 2;

/** How many gemstones the tray offers: the first ones of the results page's gemstone list. */
export const TRYON_MAX_GEMS = 4;

/**
 * The polished-metal look drawn from a single data swatch (the colour stays the data colour;
 * these only add shade and highlight): how far the dark edge mixes towards black and the
 * highlight towards white (0 = the swatch, 1 = black or white).
 */
export const METAL_SHADE_MIX = 0.45;
export const METAL_HIGHLIGHT_MIX = 0.7;
