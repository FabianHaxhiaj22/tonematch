/**
 * Three stops (highlight, body, shadow) per gemstone id, for the faceted <Gem>. From the approved
 * prototype; pearl, which the prototype lacks, uses its swatch from src/data/gemstones.json with a
 * lighter and a darker shade of it.
 */
export const GEM_STOPS = {
  citrine: ["#ffe9a8", "#e0a526", "#9a6510"],
  garnet: ["#e58a86", "#9e1b22", "#4e0a0e"],
  peridot: ["#e6f2a0", "#a3b829", "#5a6a10"],
  amber: ["#ffd08a", "#d9861c", "#7a4208"],
  coral: ["#ffc2ae", "#f07a5a", "#a23d25"],
  ruby: ["#f79aa8", "#c3123a", "#650716"],
  emerald: ["#9fe3b8", "#1f8a55", "#0b4528"],
  turquoise: ["#b5f0ea", "#39b5ae", "#136b66"],
  sapphire: ["#a9bef5", "#2446a8", "#0d1e5a"],
  amethyst: ["#dcc2f2", "#8a55c2", "#452070"],
  aquamarine: ["#d6f2f8", "#8acfe0", "#3f8da3"],
  pearl: ["#ffffff", "#efe9e1", "#b3a99b"],
} as const satisfies Record<string, readonly [string, string, string]>;

export type GemStone = keyof typeof GEM_STOPS;
