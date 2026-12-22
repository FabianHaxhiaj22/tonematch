import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CARD_PALETTE } from "@/lib/share";

/**
 * The share card is drawn on a canvas and copies the page tokens, because a canvas
 * can't read CSS variables. This keeps the copy in step with globals.css.
 */
const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");
const root = css.slice(css.indexOf(":root {"), css.indexOf("@theme"));
const light = Object.fromEntries(
  [...root.matchAll(/--tm-([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [
    m[1]!,
    m[2]!.toLowerCase(),
  ]),
);

describe("CARD_PALETTE", () => {
  it("matches the light tokens in globals.css", () => {
    expect(CARD_PALETTE).toEqual({
      bg: light.bg,
      ink: light.ink,
      muted: light.muted,
      line: light.line,
      accent: light.accent,
      goldA: light["gold-a"],
      goldB: light["gold-b"],
    });
  });
});
