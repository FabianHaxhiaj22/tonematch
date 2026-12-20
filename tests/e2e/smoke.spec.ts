import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// M0 smoke test: the production build serves the home page and it has no axe violations.
test("home page loads and is accessible", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("light only, with the design's fonts, even when the system prefers dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const styles = await page.evaluate(() => ({
    bg: getComputedStyle(document.body).backgroundColor,
    body: getComputedStyle(document.body).fontFamily,
    h1: getComputedStyle(document.querySelector("h1")!).fontFamily,
  }));
  expect(styles.bg).toBe("rgb(255, 255, 255)");
  expect(styles.body).toContain("Hanken");
  expect(styles.h1).toContain("Caslon");
});
