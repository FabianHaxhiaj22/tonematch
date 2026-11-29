/**
 * Saved results (M6c): the opt-in "Remember this result" store in this browser's localStorage.
 * Numbers and codes only (SPEC §5): never the photo, never anything that could hold one.
 */

/** The localStorage key holding the saved results (a JSON array). */
export const SAVED_STORAGE_KEY = "tm-results";

/**
 * Version of the stored entry shape. Entries with another version are skipped when reading and
 * dropped on the next write; bump it whenever the shape changes.
 */
export const SAVED_SCHEMA_VERSION = 1;

/** How many results are kept: saving one more drops the oldest (owners, M6c plan). */
export const MAX_SAVED = 20;

/** Longest id accepted when reading (ids are UUIDs; anything longer is not one of ours). */
export const SAVED_ID_MAX_LENGTH = 64;

/** CIELAB ranges accepted for the stored skin colour (L* 0–100; a*, b* within ±128). */
export const LAB_L_MAX = 100;
export const LAB_AB_LIMIT = 128;
