/**
 * Saved results (M6c) as a tiny external store for `useSyncExternalStore`, the same pattern as
 * the theme (D-037). The list is always read from localStorage (parsed again only when the stored
 * text changes), so it follows changes made in other tabs (`storage` event). Nothing is written
 * until the user clicks "Remember this result". When storage is blocked, the list is empty and
 * saving reports a failure.
 */
import { useSyncExternalStore } from "react";
import {
  deleteAllSaved,
  deleteSaved,
  parseSaved,
  SAVED_STORAGE_KEY,
  saveResult,
  type SavedContent,
  type SavedResult,
  type SaveOutcome,
  type StorageLike,
} from "@/lib/saved";

/** Random bytes in an id (hex-encoded: 32 characters). */
const ID_BYTES = 16;

const listeners = new Set<() => void>();
let cache: { raw: string | null; list: SavedResult[] } | null = null;

/** localStorage, or null when the browser blocks it (reading the property itself can throw). */
function storage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(): string | null {
  try {
    return storage()?.getItem(SAVED_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent): void {
  // null key: another tab cleared all storage.
  if (event.key === SAVED_STORAGE_KEY || event.key === null) emit();
}

/** The saved results, newest first (the same array until the stored text changes). */
export function getSavedSnapshot(): SavedResult[] {
  const raw = readRaw();
  if (cache?.raw !== raw) cache = { raw, list: parseSaved(raw) };
  return cache.list;
}

/** The server can't read this browser's storage: null means "not known yet". */
export function getServerSavedSnapshot(): null {
  return null;
}

export function subscribeSaved(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** The saved results, newest first; null before hydration. */
export function useSavedResults(): SavedResult[] | null {
  return useSyncExternalStore<SavedResult[] | null>(
    subscribeSaved,
    getSavedSnapshot,
    getServerSavedSnapshot,
  );
}

/**
 * A new random id. `crypto.getRandomValues` rather than `randomUUID`, which only exists on secure
 * origins (a phone testing over the local network uses plain http).
 */
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ID_BYTES));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function rememberResult(content: SavedContent): SaveOutcome {
  const outcome = saveResult(storage(), content, {
    id: newId(),
    savedAt: new Date().toISOString(),
  });
  emit();
  return outcome;
}

export function forgetResult(id: string): boolean {
  const ok = deleteSaved(storage(), id);
  emit();
  return ok;
}

export function forgetAllResults(): boolean {
  const ok = deleteAllSaved(storage());
  emit();
  return ok;
}

/** Tests only: forget the cached list. */
export function resetSavedStoreForTests(): void {
  cache = null;
}
