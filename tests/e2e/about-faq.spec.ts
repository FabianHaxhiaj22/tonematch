/**
 * M7.5e (D-044): the About pipeline (six step tabs over an illustration) and the FAQ search.
 * Keyboard, motion, 360 px, dark mode, Albanian and axe.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { showHeader } from "./support/header";

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const axe = async (page: Page) =>
  expect((await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze()).violations).toEqual([]);
const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const toAlbanian = async (page: Page) => {
  await showHeader(page);
  await page.getByRole("button", { name: /Shqip/ }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "sq");
};

test.describe("About pipeline", () => {
  test("six step tabs: click, arrow keys, Home and End; one panel at a time", async ({ page }) => {
    await page.goto("/about");
    const tabs = page
      .getByRole("tablist", { name: "Six steps, all in your browser" })
      .getByRole("tab");
    await expect(tabs).toHaveCount(6);
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel")).toHaveCount(1);
    await expect(page.getByRole("tabpanel")).toContainText("Step 1 of 6");

    await tabs.nth(2).click();
    await expect(page.getByRole("tabpanel")).toContainText("Cheek and forehead areas");
    await expect(page.getByTestId("pipeline-visual")).toHaveAttribute("data-step", "areas");

    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(3)).toBeFocused();
    await expect(page.getByTestId("pipeline-visual").locator("figcaption")).toContainText("L*");
    await page.keyboard.press("End");
    await expect(tabs.nth(5)).toBeFocused();
    await expect(page.getByTestId("pipeline-visual").locator("figcaption")).toContainText(
      "Best first",
    );
    await page.keyboard.press("ArrowRight");
    await expect(tabs.first()).toBeFocused();
    // Tab leaves the list for the panel (one tab stop for the whole list).
    await page.keyboard.press("Tab");
    await expect(page.getByRole("tabpanel")).toBeFocused();
  });

  test("draws the illustration and opens Under the hood; no axe violations", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    const visual = page.getByTestId("pipeline-visual");
    await visual.scrollIntoViewIfNeeded();
    await page.getByRole("tab", { name: /face points/ }).click();
    // The canvas has been painted (the mesh over the mannequin), not left blank.
    const painted = await visual
      .locator("canvas")
      .last()
      .evaluate((c: HTMLCanvasElement) => {
        const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
        for (let i = 3; i < d.length; i += 4) if (d[i]! > 0) return true;
        return false;
      });
    expect(painted).toBe(true);
    const hood = page.getByRole("tabpanel").locator("details");
    await hood.locator("summary").click();
    await expect(hood).toContainText("Face Landmarker");
    await expect(hood.locator("code")).toHaveText("src/workers/landmarker.worker.ts");
    await axe(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("tab", { name: "Recommendations" }).click();
    await axe(page);
  });

  test("fits 360 px in Albanian", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" }); // no section fading while axe reads
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/about");
    await toAlbanian(page);
    await expect(page.getByRole("tabpanel")).toContainText("Hapi 1 nga 6");
    for (let i = 0; i < 6; i++) {
      await page.getByRole("tab").nth(i).click();
      expect(await noHorizontalScroll(page)).toBe(true);
    }
    await axe(page);
  });
});

test.describe("FAQ search", () => {
  // A section that was off screen fades in when a search moves it into view, and axe would read
  // its text part-way. With reduced motion nothing is ever hidden; the fade has its own tests in
  // content.spec.ts.
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

  test("filters, opens and marks matches; says when nothing matches", async ({ page }) => {
    await page.goto("/faq");
    const search = page.getByRole("searchbox", { name: "Search the questions" });
    const status = page.getByTestId("faq-count");
    await expect(status).toHaveText("13 questions in 4 groups");
    await search.fill("iphone");
    await expect(page.locator("details")).toHaveCount(1);
    await expect(page.locator("#faq-heic")).toHaveAttribute("open", "");
    await expect(page.locator("#faq-heic mark").first()).toHaveText("iPhone");
    await expect(status).toHaveText("1 answer for “iphone”");
    await axe(page);

    await search.fill("zzzz");
    await expect(page.locator("details")).toHaveCount(0);
    await expect(page.getByTestId("faq-none")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ask us" })).toHaveAttribute("href", "/contact");

    await search.fill("");
    await expect(page.locator("details")).toHaveCount(13);
    await expect(page.locator("details[open]")).toHaveCount(0);
  });

  test("ignores accents in Albanian; fits 360 px; no axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/faq");
    await toAlbanian(page);
    await page.getByRole("searchbox", { name: "Kërko te pyetjet" }).fill("cfare");
    await expect(page.locator("mark").first()).toHaveText("Çfarë");
    expect(await noHorizontalScroll(page)).toBe(true);
    await axe(page);
  });
});
