/**
 * Try-on board (M7.5d, D-044): which pieces are on the board, and the gradient stops that draw a
 * metal from its data swatch. Pure. The board uses only the overall skin colour (`skinHex`, three
 * numbers) and the data files' swatches, never the photo.
 */
import { hexToRgb, rgbToHex } from "@/lib/color";
import type { ResultsView } from "@/lib/results";
import {
  METAL_HIGHLIGHT_MIX,
  METAL_SHADE_MIX,
  TRYON_MAX_GEMS,
  TRYON_MAX_PIECES,
  TRYON_START_PIECES,
} from "./config";

export {
  METAL_HIGHLIGHT_MIX,
  METAL_SHADE_MIX,
  TRYON_MAX_GEMS,
  TRYON_MAX_PIECES,
  TRYON_START_PIECES,
} from "./config";

/** A piece on the board: a metal (`metal:<id>`) or a gemstone (`gem:<id>`). */
export type PieceKey = `metal:${string}` | `gem:${string}`;

/** One piece the tray offers, with what the board needs to draw and label it. */
export type Piece = {
  key: PieceKey;
  kind: "metal" | "gem";
  nameKey: string;
  /** For a metal, its tier on the results page; gemstones have none. */
  tier: ResultsView["metalTiers"][number]["tier"] | null;
  /** The metal drawn (for a gemstone: the setting, the first metal on the results page). */
  metalSwatch: readonly string[];
  /** The gemstone's colour, or null for a metal. */
  gemSwatch: string | null;
};

/** Everything the tray offers, metals in results-page order, then the first gemstones. */
export function tryOnPieces(view: Pick<ResultsView, "metalTiers" | "gemstones">): Piece[] {
  const metals = view.metalTiers.flatMap(({ tier, metals }) =>
    metals.map<Piece>((m) => ({
      key: `metal:${m.id}`,
      kind: "metal",
      nameKey: m.nameKey,
      tier,
      metalSwatch: m.swatch,
      gemSwatch: null,
    })),
  );
  const setting = metals[0]?.metalSwatch;
  if (!setting) return [];
  const gems = view.gemstones.slice(0, TRYON_MAX_GEMS).map<Piece>((g) => ({
    key: `gem:${g.id}`,
    kind: "gem",
    nameKey: g.nameKey,
    tier: null,
    metalSwatch: setting,
    gemSwatch: g.swatch,
  }));
  return [...metals, ...gems];
}

/** The board when it first appears: the first metals of the top tier. */
export function startingPieces(view: Pick<ResultsView, "metalTiers">): PieceKey[] {
  const top = view.metalTiers[0]?.metals ?? [];
  return top.slice(0, TRYON_START_PIECES).map((m) => `metal:${m.id}` as const);
}

/**
 * Tap a piece: off the board if it's on, otherwise on at the end. With more than `max` pieces the
 * oldest one leaves, so the board always shows the latest picks.
 */
export function togglePiece(
  board: readonly PieceKey[],
  key: PieceKey,
  max: number = TRYON_MAX_PIECES,
): PieceKey[] {
  if (board.includes(key)) return board.filter((k) => k !== key);
  const next = [...board, key];
  return next.slice(Math.max(0, next.length - max));
}

/** Mixes a #rrggbb colour towards another by `amount` (0 = unchanged, 1 = the other colour). */
export function mixHex(hex: string, toward: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(toward);
  const k = Math.max(0, Math.min(1, amount));
  const mix = (x: number, y: number) => Math.round(x + (y - x) * k);
  return rgbToHex({ r: mix(a.r, b.r), g: mix(a.g, b.g), b: mix(a.b, b.b) });
}

/**
 * Gradient stops (offset 0–1, colour) for drawing a metal: dark edge, the swatch, a highlight,
 * the swatch, dark edge. A blended swatch (mixed metals) keeps its colours in order with the
 * highlight in the middle.
 */
export function metalStops(swatch: readonly string[]): [number, string][] {
  if (swatch.length === 0) throw new Error("metalStops: empty swatch");
  const first = swatch[0]!;
  const last = swatch[swatch.length - 1]!;
  const middle = swatch[Math.floor((swatch.length - 1) / 2)]!;
  const highlight = mixHex(middle, "#ffffff", METAL_HIGHLIGHT_MIX);
  if (swatch.length === 1) {
    const dark = mixHex(first, "#000000", METAL_SHADE_MIX);
    return [
      [0, dark],
      [0.4, first],
      [0.52, highlight],
      [0.68, first],
      [1, dark],
    ];
  }
  const stops: [number, string][] = [
    [0, mixHex(first, "#000000", METAL_SHADE_MIX)],
    ...swatch.map<[number, string]>((c, i) => [0.1 + (0.8 * i) / (swatch.length - 1), c]),
    [0.5, highlight],
    [1, mixHex(last, "#000000", METAL_SHADE_MIX)],
  ];
  return stops.sort((a, b) => a[0] - b[0]);
}
