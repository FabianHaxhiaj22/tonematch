import { describe, expect, it } from "vitest";
import {
  contentOf,
  deleteAllSaved,
  deleteSaved,
  findSame,
  findSaved,
  listSaved,
  MAX_SAVED,
  SAVED_STORAGE_KEY,
  sameContent,
  saveResult,
} from "@/lib/saved";
import {
  BlockedStorage,
  CONTENT,
  dateFor,
  ENTRY,
  FullStorage,
  idFor,
  MemoryStorage,
} from "./helpers";

/** A distinct result: the same as CONTENT with another confidence. */
const variant = (n: number) => ({ ...CONTENT, confidence: n / 1000 });

describe("save → list → open → delete one → delete all", () => {
  it("round-trips through storage", () => {
    const storage = new MemoryStorage();
    expect(listSaved(storage)).toEqual([]);

    const first = saveResult(storage, CONTENT, { id: idFor(1), savedAt: dateFor(1) });
    expect(first).toEqual({
      ok: true,
      already: false,
      entry: { v: 1, id: idFor(1), savedAt: dateFor(1), ...CONTENT },
    });
    const second = saveResult(storage, variant(500), { id: idFor(2), savedAt: dateFor(2) });
    expect(second.ok).toBe(true);

    expect(listSaved(storage).map((e) => e.id)).toEqual([idFor(2), idFor(1)]);
    expect(findSaved(storage, idFor(1))).toEqual({
      v: 1,
      id: idFor(1),
      savedAt: dateFor(1),
      ...CONTENT,
    });
    expect(findSaved(storage, "missing")).toBeNull();

    expect(deleteSaved(storage, idFor(2))).toBe(true);
    expect(listSaved(storage).map((e) => e.id)).toEqual([idFor(1)]);

    expect(deleteAllSaved(storage)).toBe(true);
    expect(listSaved(storage)).toEqual([]);
    expect(storage.data.has(SAVED_STORAGE_KEY)).toBe(false);
  });

  it("removes the key when the last result is deleted", () => {
    const storage = new MemoryStorage();
    saveResult(storage, CONTENT, { id: idFor(1), savedAt: dateFor(1) });
    deleteSaved(storage, idFor(1));
    expect(storage.data.size).toBe(0);
  });

  it("stores only the allowed fields under one key", () => {
    const storage = new MemoryStorage();
    saveResult(storage, CONTENT, { id: idFor(1), savedAt: dateFor(1) });
    expect([...storage.data.keys()]).toEqual([SAVED_STORAGE_KEY]);
    const [stored] = JSON.parse(storage.getItem(SAVED_STORAGE_KEY)!) as Record<string, unknown>[];
    expect(Object.keys(stored!).sort()).toEqual([
      "answers",
      "confidence",
      "depth",
      "id",
      "mstApprox",
      "notes",
      "savedAt",
      "skin",
      "undertone",
      "v",
    ]);
  });
});

describe("saveResult", () => {
  it("doesn't save the same result twice", () => {
    const storage = new MemoryStorage();
    saveResult(storage, CONTENT, { id: idFor(1), savedAt: dateFor(1) });
    const again = saveResult(storage, structuredClone(CONTENT), {
      id: idFor(2),
      savedAt: dateFor(2),
    });
    expect(again).toMatchObject({ ok: true, already: true, entry: { id: idFor(1) } });
    expect(listSaved(storage)).toHaveLength(1);
  });

  it("saves a result with one answer changed as a new one", () => {
    const storage = new MemoryStorage();
    saveResult(storage, CONTENT, { id: idFor(1), savedAt: dateFor(1) });
    const changed = { ...CONTENT, answers: { ...CONTENT.answers, white: "cool" as const } };
    expect(saveResult(storage, changed, { id: idFor(2), savedAt: dateFor(2) })).toMatchObject({
      ok: true,
      already: false,
    });
    expect(listSaved(storage)).toHaveLength(2);
  });

  it(`keeps the ${MAX_SAVED} newest: a ${MAX_SAVED + 1}st save drops the oldest`, () => {
    const storage = new MemoryStorage();
    for (let n = 1; n <= MAX_SAVED; n++) {
      saveResult(storage, variant(n), { id: idFor(n), savedAt: dateFor(n) });
    }
    expect(listSaved(storage)).toHaveLength(MAX_SAVED);
    saveResult(storage, variant(MAX_SAVED + 1), {
      id: idFor(MAX_SAVED + 1),
      savedAt: dateFor(MAX_SAVED + 1),
    });
    const ids = listSaved(storage).map((e) => e.id);
    expect(ids).toHaveLength(MAX_SAVED);
    expect(ids[0]).toBe(idFor(MAX_SAVED + 1));
    expect(ids).not.toContain(idFor(1));
    expect(ids).toContain(idFor(2));
  });

  it("drops invalid and old-version entries on the next write", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVED_STORAGE_KEY,
      JSON.stringify([ENTRY, { ...ENTRY, id: "old", v: 0 }, { junk: true }]),
    );
    expect(listSaved(storage)).toEqual([ENTRY]);
    saveResult(storage, variant(1), { id: idFor(1), savedAt: dateFor(1) });
    const raw = JSON.parse(storage.getItem(SAVED_STORAGE_KEY)!) as { id: string }[];
    expect(raw.map((e) => e.id)).toEqual([idFor(1), ENTRY.id]);
  });

  it("replaces a corrupt value", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVED_STORAGE_KEY, "{corrupt");
    expect(listSaved(storage)).toEqual([]);
    expect(saveResult(storage, CONTENT, { id: idFor(1), savedAt: dateFor(1) }).ok).toBe(true);
    expect(listSaved(storage)).toHaveLength(1);
  });

  it("refuses invalid content without writing", () => {
    const storage = new MemoryStorage();
    const bad = { ...CONTENT, mstApprox: 9 }; // not a "light" MST value
    expect(saveResult(storage, bad, { id: idFor(1), savedAt: dateFor(1) })).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(storage.data.size).toBe(0);
  });
});

describe("blocked, missing or full storage", () => {
  it("blocked: lists nothing and reports failures, never throws", () => {
    const storage = new BlockedStorage();
    expect(listSaved(storage)).toEqual([]);
    expect(findSaved(storage, idFor(1))).toBeNull();
    expect(saveResult(storage, CONTENT, { id: idFor(1), savedAt: dateFor(1) })).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(deleteSaved(storage, idFor(1))).toBe(false);
    expect(deleteAllSaved(storage)).toBe(false);
  });

  it("missing (null): the same", () => {
    expect(listSaved(null)).toEqual([]);
    expect(saveResult(null, CONTENT, { id: idFor(1), savedAt: dateFor(1) })).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(deleteAllSaved(null)).toBe(false);
  });

  it("full: reports 'full', keeps what was there", () => {
    const storage = new FullStorage();
    storage.data.set(SAVED_STORAGE_KEY, JSON.stringify([ENTRY]));
    expect(saveResult(storage, variant(1), { id: idFor(1), savedAt: dateFor(1) })).toEqual({
      ok: false,
      reason: "full",
    });
    expect(listSaved(storage)).toEqual([ENTRY]);
  });

  it("treats Firefox's old quota error as full, and other errors as unavailable", () => {
    const firefox = new MemoryStorage();
    firefox.setItem = () => {
      throw Object.assign(new Error("quota"), { name: "NS_ERROR_DOM_QUOTA_REACHED" });
    };
    expect(saveResult(firefox, CONTENT, { id: idFor(1), savedAt: dateFor(1) })).toMatchObject({
      reason: "full",
    });
    const odd = new MemoryStorage();
    odd.setItem = () => {
      throw "not an error object";
    };
    expect(saveResult(odd, CONTENT, { id: idFor(1), savedAt: dateFor(1) })).toMatchObject({
      reason: "unavailable",
    });
  });
});

describe("sameContent / findSame / contentOf", () => {
  it("compares every field", () => {
    expect(sameContent(CONTENT, structuredClone(CONTENT))).toBe(true);
    const changes = [
      { undertone: "cool" as const },
      { depth: "very-light" as const, mstApprox: 2 },
      { confidence: 0.5 },
      { skin: { ...CONTENT.skin, L: 61 } },
      { skin: { ...CONTENT.skin, a: 11 } },
      { skin: { ...CONTENT.skin, b: 25 } },
      { answers: { ...CONTENT.answers, veins: undefined } },
      { notes: ["noQuizAnswers" as const] },
    ];
    for (const change of changes) {
      expect(sameContent(CONTENT, { ...CONTENT, ...change }), JSON.stringify(change)).toBe(false);
    }
    expect(
      sameContent(
        { ...CONTENT, notes: ["noQuizAnswers"] },
        { ...CONTENT, notes: ["lowPhotoConfidence"] },
      ),
    ).toBe(false);
  });

  it("finds the entry with the same content and strips id/date/version", () => {
    expect(findSame([ENTRY], CONTENT)).toBe(ENTRY);
    expect(findSame([ENTRY], variant(1))).toBeNull();
    expect(contentOf(ENTRY)).toEqual(CONTENT);
  });
});
