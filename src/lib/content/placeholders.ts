/**
 * Unfinished-copy markers (M6d, D-041). Anything the owners still have to write themselves (bios,
 * photos, links, the contact address) is wrapped in white square brackets (U+27E6 … U+27E7) in the
 * message files or a config, so it shows plainly on the page and `pnpm content:check` can list it. Before v1.0.0 the list must be
 * empty (SPEC §14, M9 release checklist).
 */
import { PLACEHOLDER_CLOSE, PLACEHOLDER_OPEN } from "./config";

export type Placeholder = {
  /** 1-based line of the opening bracket. */
  line: number;
  /** 1-based column of the opening bracket (in UTF-16 code units, as editors count). */
  column: number;
  /** The whole marker, brackets included. */
  text: string;
};

/** Every marker in a text, in order. A marker may not span lines or nest. */
export function findPlaceholders(text: string): Placeholder[] {
  const found: Placeholder[] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((content, i) => {
    let from = 0;
    for (;;) {
      const start = content.indexOf(PLACEHOLDER_OPEN, from);
      if (start === -1) break;
      const end = content.indexOf(PLACEHOLDER_CLOSE, start + PLACEHOLDER_OPEN.length);
      if (end === -1) break;
      found.push({
        line: i + 1,
        column: start + 1,
        text: content.slice(start, end + PLACEHOLDER_CLOSE.length),
      });
      from = end + PLACEHOLDER_CLOSE.length;
    }
  });
  return found;
}

/** True when a string still contains a marker (e.g. a contact address not chosen yet). */
export function hasPlaceholder(text: string): boolean {
  return findPlaceholders(text).length > 0;
}

/**
 * The message keys whose text contains a marker, from a flattened message file
 * (`flattenMessages`), sorted. Used by the script to name keys rather than JSON lines.
 */
export function placeholderKeys(messages: Record<string, string>): string[] {
  return Object.entries(messages)
    .filter(([, value]) => hasPlaceholder(value))
    .map(([key]) => key)
    .sort();
}
