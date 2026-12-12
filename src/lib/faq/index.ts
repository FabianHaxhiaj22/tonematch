/**
 * FAQ search (M7.5e, D-044), pure: a match ignores case and accents, so "pergjigje" finds
 * "përgjigje" and "cfare" finds "Çfarë"; matches are mapped back onto the original text so the
 * page can highlight them as written.
 */

const COMBINING = /\p{M}/u;

/** One piece of a text: matched (highlighted) or not. */
export type Segment = { text: string; hit: boolean };

/** Lower case without accents, one character at a time, with each folded character's origin. */
function foldWithMap(text: string, locale?: string): { folded: string; origin: number[] } {
  let folded = "";
  const origin: number[] = [];
  let i = 0;
  for (const ch of text) {
    const f = ch.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale);
    // One origin per UTF-16 unit, so indexes into `folded` (as indexOf gives them) line up.
    folded += f;
    for (let k = 0; k < f.length; k++) origin.push(i);
    i += ch.length;
  }
  return { folded, origin };
}

/** The query as it is compared: folded, with runs of spaces made one and the ends trimmed. */
export function foldQuery(query: string, locale?: string): string {
  return foldWithMap(query.trim().replace(/\s+/g, " "), locale).folded;
}

/** Whether any of the texts contains the query (an empty query matches everything). */
export function matchesQuery(texts: readonly string[], query: string, locale?: string): boolean {
  const q = foldQuery(query, locale);
  if (!q) return true;
  return texts.some((text) => foldWithMap(text, locale).folded.includes(q));
}

/** The text split into matched and unmatched pieces, in order (one piece when nothing matches). */
export function highlight(text: string, query: string, locale?: string): Segment[] {
  const q = foldQuery(query, locale);
  if (!q) return [{ text, hit: false }];
  const { folded, origin } = foldWithMap(text, locale);
  const out: Segment[] = [];
  let from = 0; // in the original text
  let at = folded.indexOf(q);
  while (at !== -1) {
    const start = origin[at]!;
    const lastOrigin = origin[at + q.length - 1]!;
    // End after the whole original character the last folded character came from.
    let end = lastOrigin + String.fromCodePoint(text.codePointAt(lastOrigin)!).length;
    // ...and after any accents written as separate marks after it (decomposed text).
    while (end < text.length && COMBINING.test(text[end]!)) end++;
    if (start > from) out.push({ text: text.slice(from, start), hit: false });
    out.push({ text: text.slice(start, end), hit: true });
    from = end;
    at = folded.indexOf(q, at + q.length);
  }
  if (from < text.length) out.push({ text: text.slice(from), hit: false });
  return out;
}
