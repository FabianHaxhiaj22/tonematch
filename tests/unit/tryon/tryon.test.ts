import { describe, expect, it } from "vitest";
import {
  metalStops,
  mixHex,
  type PieceKey,
  startingPieces,
  togglePiece,
  TRYON_MAX_GEMS,
  TRYON_MAX_PIECES,
  TRYON_START_PIECES,
  tryOnPieces,
} from "@/lib/tryon";

const metal = (id: string, swatch: string[] = ["#d4af37"]) => ({
  id,
  nameKey: `metals.${id}`,
  swatch,
  reasonKey: `reasons.${id}`,
});
const VIEW = {
  metalTiers: [
    { tier: "best" as const, metals: [metal("yellow-gold"), metal("rose-gold", ["#b76e79"])] },
    { tier: "good" as const, metals: [metal("mixed", ["#d4af37", "#c0c0c0"])] },
    { tier: "care" as const, metals: [metal("silver", ["#c0c0c0"])] },
  ],
  gemstones: ["citrine", "amber", "peridot", "garnet", "coral", "topaz"].map((id) => ({
    id,
    nameKey: `gemstones.${id}`,
    swatch: "#e4a829",
  })),
};

describe("tryOnPieces", () => {
  it("lists every metal in results order with its tier, then the first gemstones", () => {
    const pieces = tryOnPieces(VIEW);
    expect(pieces.map((p) => p.key)).toEqual([
      "metal:yellow-gold",
      "metal:rose-gold",
      "metal:mixed",
      "metal:silver",
      "gem:citrine",
      "gem:amber",
      "gem:peridot",
      "gem:garnet",
    ]);
    expect(pieces.filter((p) => p.kind === "gem")).toHaveLength(TRYON_MAX_GEMS);
    expect(pieces.find((p) => p.key === "metal:silver")).toMatchObject({
      tier: "care",
      gemSwatch: null,
    });
  });

  it("sets each gemstone in the first metal", () => {
    const gem = tryOnPieces(VIEW).find((p) => p.key === "gem:amber")!;
    expect(gem).toMatchObject({ tier: null, metalSwatch: ["#d4af37"], gemSwatch: "#e4a829" });
  });

  it("offers nothing without metals", () => {
    expect(tryOnPieces({ metalTiers: [], gemstones: VIEW.gemstones })).toEqual([]);
  });
});

describe("startingPieces", () => {
  it("starts with the first metals of the top tier", () => {
    expect(TRYON_START_PIECES).toBe(2);
    expect(startingPieces(VIEW)).toEqual(["metal:yellow-gold", "metal:rose-gold"]);
  });

  it("is empty without metals", () => {
    expect(startingPieces({ metalTiers: [] })).toEqual([]);
  });
});

describe("togglePiece", () => {
  it("adds at the end and removes when tapped again", () => {
    const one = togglePiece([], "metal:silver");
    expect(one).toEqual(["metal:silver"]);
    expect(togglePiece(one, "gem:amber")).toEqual(["metal:silver", "gem:amber"]);
    expect(togglePiece(["metal:silver", "gem:amber"], "metal:silver")).toEqual(["gem:amber"]);
  });

  it("drops the oldest piece past the maximum", () => {
    expect(TRYON_MAX_PIECES).toBe(3);
    const full: PieceKey[] = ["metal:a", "metal:b", "metal:c"];
    expect(togglePiece(full, "gem:d")).toEqual(["metal:b", "metal:c", "gem:d"]);
    expect(togglePiece(["metal:a", "metal:b"], "metal:c", 2)).toEqual(["metal:b", "metal:c"]);
  });
});

describe("colours", () => {
  it("mixes towards another colour, clamped", () => {
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixHex("#d4af37", "#000000", 0)).toBe("#d4af37");
    expect(mixHex("#d4af37", "#000000", 2)).toBe("#000000");
    expect(mixHex("#d4af37", "#ffffff", -1)).toBe("#d4af37");
  });

  it("draws one swatch with dark edges and a highlight around the data colour", () => {
    const stops = metalStops(["#c0c0c0"]);
    expect(stops.map(([o]) => o)).toEqual([0, 0.4, 0.52, 0.68, 1]);
    expect(stops[1]![1]).toBe("#c0c0c0");
    expect(stops[3]![1]).toBe("#c0c0c0");
    expect(stops[0]![1]).toBe(stops[4]![1]);
  });

  it("keeps a blended swatch's colours in order, with a highlight in the middle", () => {
    const stops = metalStops(["#d4af37", "#c0c0c0"]);
    const offsets = stops.map(([o]) => o);
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    expect(stops.map(([, c]) => c)).toContain("#d4af37");
    expect(stops.map(([, c]) => c)).toContain("#c0c0c0");
    expect(stops.find(([o]) => o === 0.5)).toBeDefined();
    expect(offsets[0]).toBe(0);
    expect(offsets.at(-1)).toBe(1);
  });

  it("refuses an empty swatch", () => {
    expect(() => metalStops([])).toThrow(/empty/);
  });
});
