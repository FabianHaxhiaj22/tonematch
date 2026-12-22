import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DURATION_S, EASE_IN_OUT, EASE_OUT, EASE_SPRING } from "@/components/motion/config";
import metals from "@/data/metals.json";
import { contrastRatio } from "@/lib/color";

/**
 * Guards the design tokens in src/app/globals.css (docs/DESIGN.md): every pair
 * used for text or controls must meet WCAG 2.2 AA on the page and on the night surface
 * (SPEC §13). Decorative tokens (line, gold-a, gold-b) carry no meaning and aren't checked.
 */
// Vitest runs from the repo root (jsdom makes import.meta.url a non-file URL).
const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");

function tokens(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/--tm-([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [
      m[1]!,
      m[2]!.toLowerCase(),
    ]),
  );
}

/** The declarations of the first rule that starts with `selector {`. */
function block(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`${selector} is missing`);
  return css.slice(start, css.indexOf("}", start));
}

const ROOT = block(":root");
const PAGE = tokens(ROOT);

const TEXT = 4.5; // AA, normal-size text
const NON_TEXT = 3; // AA, focus indicators and control boundaries (1.4.11)

// [foreground, background, minimum, where it's used]
const PAIRS: [string, string, number, string][] = [
  ["ink", "bg", TEXT, "body text"],
  ["ink", "surface", TEXT, "text on cards"],
  ["ink", "sunken", TEXT, "text on bands"],
  ["muted", "bg", TEXT, "secondary text"],
  ["muted", "surface", TEXT, "secondary text on cards"],
  ["muted", "sunken", TEXT, "secondary text on bands"],
  ["accent", "bg", TEXT, "accent text and links"],
  ["accent", "surface", TEXT, "accent text on cards"],
  ["accent", "sunken", TEXT, "accent text on bands"],
  ["on-ink", "ink", TEXT, "primary button label"],
  ["focus", "bg", NON_TEXT, "focus ring"],
  ["focus", "surface", NON_TEXT, "focus ring on cards"],
  ["focus", "sunken", NON_TEXT, "focus ring on bands"],
  ["muted", "surface", NON_TEXT, "control borders"],
];

describe("design tokens (globals.css)", () => {
  it.each([
    ["bg", "#ffffff"],
    ["ink", "#151413"],
    ["sunken", "#f2f0ec"],
    ["muted", "#6b6862"],
    ["line", "#e3e0da"],
    ["accent", "#151413"],
    ["skin", "#c08a67"],
  ])("--tm-%s is %s", (name, hex) => {
    expect(PAGE[name]).toBe(hex);
  });

  it("is light only: no dark theme blocks", () => {
    expect(css).not.toContain("prefers-color-scheme");
    expect(css).not.toContain("data-theme");
  });

  it.each(PAIRS)("page: %s on %s ≥ %f (%s)", (fg, bg, min) => {
    expect(contrastRatio(PAGE[fg]!, PAGE[bg]!)).toBeGreaterThanOrEqual(min);
  });
});

// ─── Night surface, scales, shape and motion ──────────────────────────────────────────────

const NIGHT = tokens(block(".tm-night"));

function rootVar(name: string): string {
  const m = ROOT.match(new RegExp(`--tm-${name}:\\s*([^;]+);`));
  if (!m) throw new Error(`--tm-${name} is missing`);
  return m[1]!.trim();
}

describe("night surface (.tm-night)", () => {
  it.each(PAIRS)("night: %s on %s ≥ %f (%s)", (fg, bg, min) => {
    expect(contrastRatio(NIGHT[fg]!, NIGHT[bg]!)).toBeGreaterThanOrEqual(min);
  });

  it.each([
    ["ink", TEXT],
    ["muted", TEXT],
    ["accent", TEXT],
    ["focus", NON_TEXT],
  ] as const)("%s stays readable on both gradient ends", (fg, min) => {
    for (const end of ["night-a", "night-b"]) {
      expect(contrastRatio(NIGHT[fg]!, NIGHT[end]!)).toBeGreaterThanOrEqual(min);
    }
  });
});

describe("depth scale and metal stops", () => {
  it.each([
    ["very-light", "#f3d7c2"],
    ["light", "#e3b796"],
    ["medium", "#c08a67"],
    ["tan", "#a06b4a"],
    ["deep", "#7a4a30"],
    ["very-deep", "#4a2c1c"],
  ])("depth %s is %s", (depth, hex) => {
    expect(PAGE[`depth-${depth}`]).toBe(hex);
  });

  // Every single metal in the app's data has a ring gradient; "mixed" is a pair of them.
  it.each(metals.metals.map((m) => m.id).filter((id) => id !== "mixed-metals"))(
    "%s has light, mid and dark stops",
    (id) => {
      for (const stop of ["light", "mid", "dark"]) {
        expect(PAGE[`metal-${id}-${stop}`], `${id}-${stop}`).toBeDefined();
      }
    },
  );
});

describe("shape, spacing and motion tokens", () => {
  it("has no radius and no shadow", () => {
    expect(rootVar("radius")).toBe("0px");
    expect(rootVar("radius-sm")).toBe("0px");
    // A transparent zero shadow, not `none`, which would break Tailwind's shadow + ring list.
    expect(rootVar("shadow-card")).toBe("0 0 #0000");
    expect(rootVar("shadow-raised")).toBe("0 0 #0000");
  });

  it("defines the spacing scale and the page gutter", () => {
    const scale = [..."abcdefg"].map((step) => pxVar(`space-${step}`));
    expect(scale).toEqual([4, 8, 16, 24, 40, 64, 104]);
    expect(rootVar("gutter")).toBe("clamp(16px, 4.5vw, 64px)");
  });

  it("uses the design's easings and durations", () => {
    expect([...EASE_OUT]).toEqual([0.16, 1, 0.3, 1]);
    expect([...EASE_IN_OUT]).toEqual([0.65, 0, 0.35, 1]);
    expect(DURATION_S).toEqual({ fast: 0.2, base: 0.45, ui: 0.6, slow: 0.9, hero: 1.2 });
  });

  it("CSS durations match the Motion config", () => {
    for (const [name, seconds] of Object.entries(DURATION_S)) {
      expect(rootVar(`dur-${name}`)).toBe(`${Math.round(seconds * 1000)}ms`);
    }
  });

  it("CSS easings match the Motion config", () => {
    expect(rootVar("ease-out")).toBe(`cubic-bezier(${EASE_OUT.join(", ")})`);
    expect(rootVar("ease-in-out")).toBe(`cubic-bezier(${EASE_IN_OUT.join(", ")})`);
    expect(rootVar("ease-spring")).toBe(`cubic-bezier(${EASE_SPRING.join(", ")})`);
  });
});

/** A `px` token as a number. */
function pxVar(name: string): number {
  return Number(rootVar(name).replace("px", ""));
}
