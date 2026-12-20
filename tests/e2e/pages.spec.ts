/**
 * Every page, as built: it fits 360 px without horizontal scrolling and passes axe (WCAG 2.2 AA).
 * Ported from the superseded layout-system branch; its container-width and root-font checks
 * belonged to that system and are not carried over.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Every page with its own route (the flow pages show their empty states here). */
const PAGES = [
  "/",
  "/guide",
  "/about",
  "/faq",
  "/contact",
  "/my-results",
  "/analyze",
  "/quiz",
  "/results",
];

const h1 = (page: Page) => page.getByRole("heading", { level: 1 }).filter({ visible: true });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("no horizontal scrolling at 360 px on any page", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const path of PAGES) {
    await page.goto(path);
    await expect(h1(page)).toBeVisible();
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(fits, path).toBe(true);
  }
});

test("axe finds nothing on any page", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(path);
    await expect(h1(page)).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
    expect(results.violations, path).toEqual([]);
  }
});
