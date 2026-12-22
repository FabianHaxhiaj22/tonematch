/**
 * PR 4a (M7.5d, D-044): the undertone guess (asked before the photo, shown next to the reading)
 * and the try-on board, against the production build with the real worker. Structure only: no
 * assertion about the fixture person's colours (tests/fixtures/SOURCES.md).
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { answerQuiz, reachCalibration, reachResults, WARM } from "./support/flow";
import * as photos from "./support/photos";
import { showHeader } from "./support/header";

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("a guess made before the photo is shown next to the reading, and is never stored", async ({
  page,
}) => {
  await page.goto("/analyze");
  const card = page.getByRole("group", {
    name: "Just for fun: what do you think your undertone is?",
  });
  await card.getByText("Warm", { exact: true }).click();
  await expect(card.getByRole("radio", { name: "Warm" })).toBeChecked();
  await expect(page.getByText("Noted. You'll see it next to your result.")).toBeVisible();

  await page.getByLabel("Choose a photo").filter({ visible: true }).setInputFiles(photos.closeUp());
  await reachCalibration(page);
  await page.getByRole("button", { name: "Skip: no paper in my photo" }).click();
  await answerQuiz(page, WARM);
  await page.getByRole("link", { name: "See my results" }).click();
  await expect(page).toHaveURL("/results");

  const compare = page.getByTestId("guess-compare");
  await expect(compare).toBeVisible();
  await expect(compare).toHaveAttribute("data-outcome", /^(agree|close|apart|uncertain)$/);
  await expect(compare.getByRole("img")).toHaveAccessibleName(
    /^You guessed Warm\. ToneMatch's reading: .+\.$/,
  );

  // Never stored: not in any storage before or after "Remember this result".
  await page.getByRole("button", { name: "Remember this result" }).click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  const stored = await page.evaluate(() => ({
    local: JSON.stringify({ ...localStorage }),
    session: sessionStorage.length,
  }));
  expect(stored.local).not.toMatch(/guess/i);
  expect(stored.session).toBe(0);
  await axe(page);
});

test("without a guess there is no comparison", async ({ page }) => {
  await reachResults(page);
  await expect(page.getByTestId("guess-compare")).toHaveCount(0);
});

test("the try-on board compares up to three pieces on the skin colour", async ({ page }) => {
  await reachResults(page);
  const board = page.getByTestId("tryon-board");
  await board.scrollIntoViewIfNeeded();
  const placed = board.locator("[data-on-board]");
  await expect(placed).toHaveCount(2);

  const gems = page.locator("[data-piece^='gem:']");
  await gems.nth(0).click();
  await expect(placed).toHaveCount(3);
  await gems.nth(1).click();
  await expect(placed).toHaveCount(3);
  await expect(page.locator("[data-piece][aria-pressed=true]")).toHaveCount(3);

  // The board is the sampled skin colour: the same hex as the depth box's swatch.
  const skin = await board.getAttribute("data-skin");
  expect(skin).toMatch(/^#[0-9a-f]{6}$/);
  expect(await board.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    `rgb(${[1, 3, 5].map((i) => parseInt(skin!.slice(i, i + 2), 16)).join(", ")})`,
  );
  // Drawings only: no image on the board (the share card's preview elsewhere is its own picture).
  await expect(board.locator("img, canvas, image")).toHaveCount(0);

  await page.getByRole("button", { name: "Clear the board" }).click();
  await expect(placed).toHaveCount(0);
  await expect(page.getByText("Tap a metal or gemstone below to place it here.")).toBeVisible();
  await axe(page);
});

test("English and Albanian pass axe; no horizontal scroll at 360 px", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/analyze");
  await expect(page.getByTestId("guess-card")).toBeVisible();
  await axe(page);
  await page.getByTestId("guess-card").getByText("Not sure", { exact: true }).click();
  await page.getByLabel("Choose a photo").filter({ visible: true }).setInputFiles(photos.closeUp());
  await reachCalibration(page);
  await page.getByRole("button", { name: "Skip: no paper in my photo" }).click();
  await answerQuiz(page, WARM);
  await page.getByRole("link", { name: "See my results" }).click();
  await expect(page.getByTestId("guess-compare")).toHaveAttribute("data-outcome", "unsure");
  await page.getByTestId("tryon").scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await axe(page);

  await showHeader(page);
  await page.getByRole("button", { name: /Shqip/ }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "sq");
  await expect(page.getByRole("heading", { name: "Krahasoji mbi ngjyrën tënde" })).toBeVisible();
  await expect(page.getByText("Hamendësimi yt dhe leximi")).toBeVisible();
  await axe(page);
});
