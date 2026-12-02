import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DURATION_S, EASE_OUT, EASE_SPRING } from "@/components/motion/config";
import { contrastRatio } from "@/lib/color";

/**
 * Guards the Atelier palette in src/app/globals.css (D-034): every pair used for text or
 * controls must meet WCAG 2.2 AA in both themes (SPEC §13), so a token edit can't quietly break
 * contrast. Decorative tokens (line, gold-a, gold-b) carry no meaning and aren't checked.
 */
// Vitest runs from the repo root (jsdom makes import.meta.url a non-file URL).
const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");
const DARK_MARKER = "@media (prefers-color-scheme: dark)";

function tokens(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/--tm-([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1]!, m[2]!]),
  );
}

const FORCED_DARK_MARKER = ':root[data-theme="dark"] {';
const darkStart = css.indexOf(DARK_MARKER);
const forcedDarkStart = css.indexOf(FORCED_DARK_MARKER);
const THEMES = {
  light: tokens(css.slice(0, darkStart)),
  dark: tokens(css.slice(darkStart, forcedDarkStart)),
};
// D-037: dark is defined twice (system preference, and the user's explicit choice).
const FORCED_DARK = tokens(css.slice(forcedDarkStart, css.indexOf("@theme")));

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
  it("the forced-dark block (data-theme) matches the system-dark block exactly", () => {
    expect(forcedDarkStart).toBeGreaterThan(darkStart);
    expect(FORCED_DARK).toEqual(THEMES.dark);
  });

  it("a forced light theme opts out of the system dark block", () => {
    expect(css).toContain(':root:not([data-theme="light"]) {');
  });

  it("defines the same tokens for light and dark", () => {
    expect(Object.keys(THEMES.light).length).toBeGreaterThanOrEqual(11);
    expect(Object.keys(THEMES.dark).sort()).toEqual(Object.keys(THEMES.light).sort());
  });

  for (const [theme, t] of Object.entries(THEMES)) {
    it.each(PAIRS)(`${theme}: %s on %s ≥ %f (%s)`, (fg, bg, min) => {
      expect(t[fg], `--tm-${fg}`).toBeDefined();
      expect(t[bg], `--tm-${bg}`).toBeDefined();
      expect(contrastRatio(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(min);
    });
  }
});

// ─── M7.5 (D-043): night surface, shape and motion tokens ─────────────────────────────────

const nightStart = css.indexOf(".tm-night {");
const NIGHT = tokens(css.slice(nightStart, css.indexOf("}", nightStart)));

/** The value of a custom property in the light :root block. */
function lightVar(name: string): string {
  const m = css.slice(0, darkStart).match(new RegExp(`--tm-${name}:\s*([^;]+);`));
  if (!m) throw new Error(`--tm-${name} is missing`);
  return m[1]!.trim();
}

describe("night surface (.tm-night)", () => {
  it("reuses the dark token values exactly, so the dark contrast table covers it", () => {
    expect(nightStart).toBeGreaterThan(0);
    const { "night-a": a, "night-b": b, ...rest } = NIGHT;
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(rest).toEqual(THEMES.dark);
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

describe("shape and motion tokens", () => {
  it("defines the radius scale and both shadows", () => {
    expect(lightVar("radius")).toBe("16px");
    expect(lightVar("radius-sm")).toBe("10px");
    expect(lightVar("shadow-card")).toMatch(/rgb/);
    expect(lightVar("shadow-raised")).toMatch(/rgb/);
  });

  it("CSS durations match the Motion config", () => {
    for (const [name, seconds] of Object.entries(DURATION_S)) {
      expect(lightVar(`dur-${name}`)).toBe(`${Math.round(seconds * 1000)}ms`);
    }
  });

  it("CSS easings match the Motion config", () => {
    expect(lightVar("ease-out")).toBe(`cubic-bezier(${EASE_OUT.join(", ")})`);
    expect(lightVar("ease-spring")).toBe(`cubic-bezier(${EASE_SPRING.join(", ")})`);
  });
});
