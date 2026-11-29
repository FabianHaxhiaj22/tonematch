/** Fake storages and a valid saved entry for the saved-results tests (numbers only). */
import type { SavedContent, SavedResult, StorageLike } from "@/lib/saved";

/** An in-memory Storage. */
export class MemoryStorage implements StorageLike {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, String(value));
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

/** Storage the browser blocks: every access throws a SecurityError. */
export class BlockedStorage implements StorageLike {
  getItem(): string | null {
    throw new DOMException("blocked", "SecurityError");
  }
  setItem(): void {
    throw new DOMException("blocked", "SecurityError");
  }
  removeItem(): void {
    throw new DOMException("blocked", "SecurityError");
  }
}

/** Storage with no room left: reads work, writes throw QuotaExceededError. */
export class FullStorage extends MemoryStorage {
  override setItem(): void {
    throw new DOMException("full", "QuotaExceededError");
  }
}

export const CONTENT: SavedContent = {
  undertone: "warm",
  depth: "light",
  mstApprox: 3,
  confidence: 0.744,
  skin: { L: 62, a: 10, b: 24 },
  answers: { veins: "warm", daylight: "warm", metal: "neutral", white: "unsure" },
  notes: [],
};

export const ENTRY: SavedResult = {
  v: 1,
  id: "0123456789abcdef0123456789abcdef",
  savedAt: "2026-11-29T14:05:00.000Z",
  ...CONTENT,
};

/** A distinct id for entry number `n`. */
export const idFor = (n: number) => n.toString(16).padStart(32, "0");

/** An ISO date `n` minutes after a fixed start. */
export const dateFor = (n: number) => new Date(Date.UTC(2026, 10, 29, 9, n)).toISOString();
