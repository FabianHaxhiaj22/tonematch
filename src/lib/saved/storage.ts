/**
 * Saved results in a Storage-like object (localStorage in the app, a fake in tests). Pure apart
 * from the storage passed in. Every function copes with storage that is missing, blocked (private
 * modes, site settings: access throws) or full, and never throws: reading gives an empty list,
 * writing reports a failure.
 *
 * The stored value is a JSON array, newest first. Entries are validated one by one on every read,
 * so one bad entry (corrupt, edited, another schema version) is skipped without losing the rest,
 * and it is dropped the next time the list is written.
 */
import { QUIZ_QUESTIONS } from "@/lib/analysis/undertone";
import { MAX_SAVED, SAVED_SCHEMA_VERSION, SAVED_STORAGE_KEY } from "./config";
import { SavedResultSchema, type SavedContent, type SavedResult } from "./schema";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Why a write failed: no usable storage (missing or blocked), or the quota is used up. */
export type SaveFailure = "unavailable" | "full";

export type SaveOutcome =
  /** `already`: the same result was saved before; nothing was written. */
  { ok: true; entry: SavedResult; already: boolean } | { ok: false; reason: SaveFailure };

/** Parse the stored value: valid entries only, newest first. Never throws. */
export function parseSaved(raw: string | null): SavedResult[] {
  if (raw === null) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const entries: SavedResult[] = [];
  for (const item of value) {
    const parsed = SavedResultSchema.safeParse(item);
    if (parsed.success) entries.push(parsed.data);
  }
  // Stable sort: entries saved at the same instant keep their stored order.
  return entries.sort((x, y) => Date.parse(y.savedAt) - Date.parse(x.savedAt));
}

function read(storage: StorageLike | null): SavedResult[] {
  if (!storage) return [];
  try {
    return parseSaved(storage.getItem(SAVED_STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Chromium and WebKit: QuotaExceededError; old Firefox: NS_ERROR_DOM_QUOTA_REACHED. */
const QUOTA_ERROR_NAMES = ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"];

function isQuotaError(error: unknown): boolean {
  // By name, not instanceof: a DOMException from another realm isn't an `Error` here.
  const name = typeof error === "object" && error !== null && "name" in error ? error.name : null;
  return typeof name === "string" && QUOTA_ERROR_NAMES.includes(name);
}

/** Write the list (or remove the key when it is empty, so nothing is left behind). */
function write(storage: StorageLike | null, entries: SavedResult[]): SaveFailure | null {
  if (!storage) return "unavailable";
  try {
    if (entries.length === 0) storage.removeItem(SAVED_STORAGE_KEY);
    else storage.setItem(SAVED_STORAGE_KEY, JSON.stringify(entries));
    return null;
  } catch (error) {
    return isQuotaError(error) ? "full" : "unavailable";
  }
}

/** The saved results that pass validation, newest first. */
export function listSaved(storage: StorageLike | null): SavedResult[] {
  return read(storage);
}

/** One saved result by id, or null. */
export function findSaved(storage: StorageLike | null, id: string): SavedResult | null {
  return read(storage).find((e) => e.id === id) ?? null;
}

/** The content of an entry, without its id, date and version. */
export function contentOf(entry: SavedResult): SavedContent {
  const { undertone, depth, mstApprox, confidence, skin, answers, notes } = entry;
  return { undertone, depth, mstApprox, confidence, skin, answers, notes };
}

/**
 * True when two results are the same: same numbers, same notes and the same answer to every
 * question. Changing one answer makes a different result (it can be saved separately).
 */
export function sameContent(x: SavedContent, y: SavedContent): boolean {
  return (
    x.undertone === y.undertone &&
    x.depth === y.depth &&
    x.mstApprox === y.mstApprox &&
    x.confidence === y.confidence &&
    x.skin.L === y.skin.L &&
    x.skin.a === y.skin.a &&
    x.skin.b === y.skin.b &&
    QUIZ_QUESTIONS.every((q) => x.answers[q] === y.answers[q]) &&
    x.notes.length === y.notes.length &&
    x.notes.every((n, i) => n === y.notes[i])
  );
}

/** The saved entry with the same content, if there is one. */
export function findSame(
  entries: readonly SavedResult[],
  content: SavedContent,
): SavedResult | null {
  return entries.find((e) => sameContent(contentOf(e), content)) ?? null;
}

/**
 * Save a result as the newest entry and keep the MAX_SAVED newest (the oldest is dropped).
 * A result that is already saved is not saved again. Invalid content is refused (reported as
 * "unavailable": it never reaches storage). Entries that no longer validate are dropped.
 */
export function saveResult(
  storage: StorageLike | null,
  content: SavedContent,
  meta: { id: string; savedAt: string },
): SaveOutcome {
  const entries = read(storage);
  const existing = findSame(entries, content);
  if (existing) return { ok: true, entry: existing, already: true };

  const parsed = SavedResultSchema.safeParse({ v: SAVED_SCHEMA_VERSION, ...meta, ...content });
  if (!parsed.success) return { ok: false, reason: "unavailable" };
  const entry = parsed.data;

  const failure = write(storage, [entry, ...entries].slice(0, MAX_SAVED));
  return failure ? { ok: false, reason: failure } : { ok: true, entry, already: false };
}

/** Delete one saved result. Returns false when storage couldn't be written. */
export function deleteSaved(storage: StorageLike | null, id: string): boolean {
  const entries = read(storage);
  return (
    write(
      storage,
      entries.filter((e) => e.id !== id),
    ) === null
  );
}

/** Delete every saved result (the key is removed). Returns false when storage couldn't be written. */
export function deleteAllSaved(storage: StorageLike | null): boolean {
  return write(storage, []) === null;
}
