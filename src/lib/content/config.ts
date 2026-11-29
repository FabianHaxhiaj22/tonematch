/**
 * Content settings (M6d, D-041).
 */

/**
 * Opening and closing brackets of an unfinished-copy marker: U+27E6 and U+27E7 (white square
 * brackets). Built from their code points so this file never matches itself.
 */
export const PLACEHOLDER_OPEN = String.fromCodePoint(0x27e6);
export const PLACEHOLDER_CLOSE = String.fromCodePoint(0x27e7);

/** Folders `pnpm content:check` scans, relative to the repo root. */
export const CONTENT_SCAN_DIRS = ["src"] as const;

/** File types it reads (text sources and message files). */
export const CONTENT_SCAN_EXTENSIONS = [".ts", ".tsx", ".json", ".md", ".css"] as const;
