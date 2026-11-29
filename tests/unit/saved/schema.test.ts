import { describe, expect, it } from "vitest";
import { DEPTH_SCALE } from "@/lib/analysis/config";
import { parseSaved, SAVED_NOTES, SavedResultSchema } from "@/lib/saved";
import { ENTRY } from "./helpers";

const valid = (value: unknown) => SavedResultSchema.safeParse(value).success;

describe("SavedResultSchema", () => {
  it("accepts a valid entry, also with unanswered questions and every note", () => {
    expect(valid(ENTRY)).toBe(true);
    expect(valid({ ...ENTRY, answers: {} })).toBe(true);
    expect(valid({ ...ENTRY, notes: [...SAVED_NOTES] })).toBe(true);
    expect(valid({ ...ENTRY, confidence: 0 })).toBe(true);
    expect(valid({ ...ENTRY, confidence: 1 })).toBe(true);
  });

  it("accepts every MST value with its own depth", () => {
    for (const row of DEPTH_SCALE) {
      expect(valid({ ...ENTRY, depth: row.label, mstApprox: row.mst }), String(row.mst)).toBe(true);
    }
  });

  it("rejects another schema version", () => {
    expect(valid({ ...ENTRY, v: 2 })).toBe(false);
    expect(valid({ ...ENTRY, v: 0 })).toBe(false);
    const noVersion: Partial<typeof ENTRY> = { ...ENTRY };
    delete noVersion.v;
    expect(valid(noVersion)).toBe(false);
  });

  it("rejects values out of range", () => {
    expect(valid({ ...ENTRY, confidence: 1.01 })).toBe(false);
    expect(valid({ ...ENTRY, confidence: -0.1 })).toBe(false);
    expect(valid({ ...ENTRY, mstApprox: 0, depth: "very-light" })).toBe(false);
    expect(valid({ ...ENTRY, mstApprox: 11, depth: "very-deep" })).toBe(false);
    expect(valid({ ...ENTRY, mstApprox: 2.5 })).toBe(false);
    expect(valid({ ...ENTRY, skin: { L: 101, a: 0, b: 0 } })).toBe(false);
    expect(valid({ ...ENTRY, skin: { L: 50, a: 0, b: 200 } })).toBe(false);
    expect(valid({ ...ENTRY, skin: { L: Number.NaN, a: 0, b: 0 } })).toBe(false);
  });

  it("rejects an MST value that doesn't belong to the depth", () => {
    expect(valid({ ...ENTRY, depth: "light", mstApprox: 8 })).toBe(false);
    expect(valid({ ...ENTRY, depth: "very-deep", mstApprox: 1 })).toBe(false);
  });

  it("rejects unknown labels, answers, notes and malformed ids or dates", () => {
    expect(valid({ ...ENTRY, undertone: "olive" })).toBe(false);
    expect(valid({ ...ENTRY, depth: "fair" })).toBe(false);
    expect(valid({ ...ENTRY, answers: { veins: "green" } })).toBe(false);
    expect(valid({ ...ENTRY, notes: ["bothCanWork"] })).toBe(false);
    expect(valid({ ...ENTRY, id: "" })).toBe(false);
    expect(valid({ ...ENTRY, id: "../../etc" })).toBe(false);
    expect(valid({ ...ENTRY, id: "a".repeat(65) })).toBe(false);
    expect(valid({ ...ENTRY, savedAt: "yesterday" })).toBe(false);
  });

  it("rejects extra keys anywhere, so nothing else (an image above all) can be stored", () => {
    expect(valid({ ...ENTRY, photo: "data:image/jpeg;base64,AAAA" })).toBe(false);
    expect(valid({ ...ENTRY, skin: { ...ENTRY.skin, hex: "#cc9988" } })).toBe(false);
    expect(valid({ ...ENTRY, answers: { ...ENTRY.answers, image: "blob:x" } })).toBe(false);
  });
});

describe("parseSaved", () => {
  it("returns nothing for a missing value, corrupt JSON or a non-array", () => {
    expect(parseSaved(null)).toEqual([]);
    expect(parseSaved("{not json")).toEqual([]);
    expect(parseSaved('{"v":1}')).toEqual([]);
    expect(parseSaved('"text"')).toEqual([]);
  });

  it("keeps the valid entries and skips invalid or old-version ones", () => {
    const raw = JSON.stringify([ENTRY, { ...ENTRY, id: "b", v: 0 }, "junk", null, { id: "c" }]);
    expect(parseSaved(raw)).toEqual([ENTRY]);
  });

  it("sorts newest first, keeping stored order for equal dates", () => {
    const a = { ...ENTRY, id: "a", savedAt: "2026-11-01T10:00:00.000Z" };
    const b = { ...ENTRY, id: "b", savedAt: "2026-11-03T10:00:00Z" };
    const c = { ...ENTRY, id: "c", savedAt: "2026-11-02T10:00:00.000Z" };
    const d = { ...ENTRY, id: "d", savedAt: "2026-11-02T10:00:00.000Z" };
    expect(parseSaved(JSON.stringify([a, b, c, d])).map((e) => e.id)).toEqual(["b", "c", "d", "a"]);
  });
});
