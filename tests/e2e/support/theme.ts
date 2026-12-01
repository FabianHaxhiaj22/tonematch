/**
 * Switching the emulated colour scheme in e2e tests.
 */
import { expect, type Page } from "@playwright/test";

/**
 * Relative luminance (WCAG) above which the header wordmark counts as light text, i.e. the dark
 * theme's ink. The light theme's ink is near black (well under 0.1); the dark theme's near white.
 */
const LIGHT_TEXT_MIN_LUMINANCE = 0.5;

/**
 * Emulate `prefers-color-scheme: dark` (motion stays reduced) and wait until the page has
 * actually re-styled: the header wordmark's computed text colour is the dark theme's light ink.
 * Without the wait, axe could run in between and measure the old (dark) ink on the new (dark)
 * background: contrast 1.07, seen twice on CI (D-042 follow-up).
 */
export async function useDarkScheme(page: Page): Promise<void> {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const wordmark = document.querySelector("header a span");
        if (!wordmark) return 0;
        const [r, g, b] = (getComputedStyle(wordmark).color.match(/[\d.]+/g) ?? []).map(Number);
        const lin = (c = 0) => {
          const s = c / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      }),
    )
    .toBeGreaterThan(LIGHT_TEXT_MIN_LUMINANCE);
}
