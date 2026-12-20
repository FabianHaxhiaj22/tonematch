import { describe, expect, it } from "vitest";
import metalsFile from "@/data/metals.json";
import { affinityBars, topMetals, UNDERTONE_COLUMNS } from "@/lib/guide";

const metals = metalsFile.metals;

describe("topMetals", () => {
  it("names the metals with the highest affinity for each undertone, ties by display order", () => {
    expect(topMetals(metals, "warm", 2)).toEqual(["yellow-gold", "rose-gold"]);
    expect(topMetals(metals, "cool", 2)[0]).toBe("silver");
  });
  it("neutral names no single winner when every family scores alike", () => {
    expect(topMetals(metals, "neutral", 0)).toEqual([]);
  });
});

describe("affinityBars", () => {
  it("gives every metal one bar per undertone, as whole percentages in display order", () => {
    for (const column of UNDERTONE_COLUMNS) {
      const bars = affinityBars(metals, column);
      expect(bars).toHaveLength(metals.length);
      expect(bars.map((b) => b.id)).toEqual(
        [...metals].sort((a, b) => a.order - b.order).map((m) => m.id),
      );
      for (const b of bars) expect(Number.isInteger(b.percent)).toBe(true);
    }
    expect(affinityBars(metals, "warm").find((b) => b.id === "yellow-gold")!.percent).toBe(100);
    expect(affinityBars(metals, "cool").find((b) => b.id === "yellow-gold")!.percent).toBe(35);
  });
});
