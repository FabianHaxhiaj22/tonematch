import { describe, expect, it } from "vitest";
import gemstones from "@/data/gemstones.json";
import { DEPTH_SCALE } from "@/lib/analysis/config";
import { depthBands, groupByPalette, paletteOf } from "@/lib/guide";
import { DEPTHS } from "@/lib/recommend/schema";

const aff = (cool: number, warm: number) => ({ cool, neutral: 0.5, warm });

describe("paletteOf", () => {
  it("follows the higher of the warm and cool scores", () => {
    expect(paletteOf(aff(0.4, 1))).toBe("warm");
    expect(paletteOf(aff(1, 0.4))).toBe("cool");
    expect(paletteOf(aff(0.7, 0.7))).toBe("balanced");
  });

  it("ignores the neutral score", () => {
    expect(paletteOf({ cool: 0.2, neutral: 1, warm: 0.3 })).toBe("warm");
  });
});

describe("groupByPalette", () => {
  it("groups in warm, cool, balanced order, sorts by `order`, and drops empty groups", () => {
    const items = [
      { id: "c2", affinity: aff(1, 0), order: 4 },
      { id: "w", affinity: aff(0, 1), order: 9 },
      { id: "c1", affinity: aff(1, 0), order: 2 },
    ];
    expect(groupByPalette(items).map((g) => [g.palette, g.items.map((i) => i.id)])).toEqual([
      ["warm", ["w"]],
      ["cool", ["c1", "c2"]],
    ]);
  });

  it("puts every gemstone in the data in exactly one group", () => {
    const groups = groupByPalette(gemstones.gemstones);
    const ids = groups.flatMap((g) => g.items.map((i) => i.id));
    expect(ids.sort()).toEqual(gemstones.gemstones.map((g) => g.id).sort());
    expect(groups.map((g) => g.palette)).toEqual(["warm", "cool"]); // today's data: 6 + 6
  });

  it("includes a balanced group when the data has one", () => {
    const groups = groupByPalette([{ id: "x", affinity: aff(0.5, 0.5), order: 1 }]);
    expect(groups).toEqual([
      { palette: "balanced", items: [expect.objectContaining({ id: "x" })] },
    ]);
  });
});

describe("depthBands", () => {
  it("merges consecutive rows with the same label into MST ranges", () => {
    expect(
      depthBands([
        { mst: 1, label: "a" },
        { mst: 2, label: "a" },
        { mst: 3, label: "b" },
        { mst: 4, label: "c" },
        { mst: 5, label: "c" },
      ]),
    ).toEqual([
      { label: "a", from: 1, to: 2 },
      { label: "b", from: 3, to: 3 },
      { label: "c", from: 4, to: 5 },
    ]);
    expect(depthBands([])).toEqual([]);
  });

  it("covers MST 1–10 and every depth label, in order, from the real table", () => {
    const bands = depthBands(DEPTH_SCALE);
    expect(bands.map((b) => b.label)).toEqual([...DEPTHS]);
    expect(bands[0]!.from).toBe(1);
    expect(bands[bands.length - 1]!.to).toBe(10);
    for (let i = 1; i < bands.length; i++) expect(bands[i]!.from).toBe(bands[i - 1]!.to + 1);
  });
});
