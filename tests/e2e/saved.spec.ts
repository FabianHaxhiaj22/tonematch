/**
 * Saved results (M6c) with the real MediaPipe flow: "Remember this result" → /my-results → open →
 * delete one → delete all; what localStorage holds; axe and 360 px on every new screen.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { h1, reachResults } from "./support/flow";
import { showHeader } from "./support/header";

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const ALLOWED_KEYS = [
  "answers",
  "confidence",
  "depth",
  "id",
  "mstApprox",
  "notes",
  "savedAt",
  "skin",
  "undertone",
  "v",
];

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

const storage = (page: Page) => page.evaluate(() => ({ ...localStorage }));
const remember = (page: Page) => page.getByRole("button", { name: "Remember this result" });
const rows = (page: Page) => page.locator("[data-saved-id]");

/** Save the current result, then save a second one with a different answer to question 4. */
async function saveTwo(page: Page) {
  await reachResults(page);
  await remember(page).click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  await expect(remember(page)).toHaveCount(0);

  // Change the white/cream answer: a different result, so it can be saved too.
  await page
    .getByRole("navigation", { name: "Steps" })
    .getByRole("link", { name: "2. Refine" })
    .click();
  await expect(page).toHaveURL("/quiz");
  await page.getByRole("button", { name: "Change answer to question 4" }).click();
  await page.getByRole("radio", { name: "Pure white", exact: true }).check();
  await page.getByRole("button", { name: "See my answers" }).click();
  await page.getByRole("link", { name: "See my results" }).click();
  await expect(remember(page)).toBeVisible();
  await remember(page).click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("save → /my-results → open → delete one → delete all", async ({ page }) => {
  await reachResults(page);
  // Nothing is stored before the click.
  expect(await storage(page)).toEqual({});
  await saveTwo(page);

  await page.getByRole("contentinfo").getByRole("link", { name: "My results" }).click();
  await expect(page).toHaveURL("/my-results");
  await expect(h1(page)).toHaveText("My results");
  await expect(rows(page)).toHaveCount(2);
  await expect(
    page.getByText(/Stored only in this browser on this device\. Clearing your browser data/),
  ).toBeVisible();

  // Open the newest.
  await rows(page)
    .first()
    .getByRole("link", { name: /^Open result from / })
    .click();
  await expect(page).toHaveURL(/\/my-results#id=[0-9a-f]{32}$/);
  await expect(page.getByText(/^Saved on \d{1,2} \w+ \d{4}/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Metals for you" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Share your result" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start again" })).toHaveCount(0);
  await page.getByRole("link", { name: "Back to my results" }).click();
  await expect(page).toHaveURL("/my-results");

  // Delete one: no dialog, announced.
  await rows(page)
    .first()
    .getByRole("button", { name: /^Delete result from / })
    .click();
  await expect(page.getByRole("status")).toHaveText("Result deleted.");
  await expect(rows(page)).toHaveCount(1);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Delete all: the dialog first; Escape cancels.
  await page.getByRole("button", { name: "Delete all" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete all saved results?" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(rows(page)).toHaveCount(1);
  // Focus is kept inside the open dialog (native modal).
  await page.getByRole("button", { name: "Delete all" }).click();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await dialog.getByRole("button", { name: "Delete all" }).click();
  await expect(page.getByRole("status")).toHaveText("All saved results deleted.");
  await expect(page.getByRole("heading", { name: "No saved results yet" })).toBeVisible();
  expect(await storage(page)).toEqual({});
});

test("localStorage holds only tm-results, with the allowed keys and no image data", async ({
  page,
}) => {
  await saveTwo(page);
  const stored = await storage(page);
  expect(Object.keys(stored)).toEqual(["tm-results"]);
  const raw = stored["tm-results"]!;
  expect(raw).not.toMatch(/data:|blob:|base64/);
  const entries = JSON.parse(raw) as Record<string, unknown>[];
  expect(entries).toHaveLength(2);
  for (const e of entries) {
    expect(Object.keys(e).sort()).toEqual(ALLOWED_KEYS);
    expect(Object.keys(e.skin as object).sort()).toEqual(["L", "a", "b"]);
  }
  // The saved results survive a reload (the live result doesn't).
  await page.goto("/my-results");
  await expect(rows(page)).toHaveCount(2);
});

test("the saved result's id never reaches the server; old ?id= links still open", async ({
  page,
}) => {
  await saveTwo(page);
  const sent: string[] = [];
  page.on("request", (r) => sent.push(r.url() + JSON.stringify(r.headers())));
  await page.getByRole("contentinfo").getByRole("link", { name: "My results" }).click();
  await rows(page)
    .first()
    .getByRole("link", { name: /^Open result from / })
    .click();
  const back = page.getByRole("link", { name: "Back to my results" });
  await expect(back).toBeVisible();
  const id = new URL(page.url()).hash.slice("#id=".length);
  expect(id).toMatch(/^[0-9a-f]{32}$/);

  // The browser's back and forward, and the footer link while a result is open.
  await page.goBack();
  await expect(rows(page)).toHaveCount(2);
  await page.goForward();
  await expect(back).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "My results" }).click();
  await expect(rows(page)).toHaveCount(2);

  // A reload of an opened result.
  await page.goto(`/my-results#id=${id}`);
  await page.reload();
  await expect(back).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(sent.filter((s) => s.includes(id))).toEqual([]);

  // An old link opens, and the address is rewritten.
  await page.goto(`/my-results?id=${id}`);
  await expect(back).toBeVisible();
  await expect(page).toHaveURL(`/my-results#id=${id}`);
});

test.describe("accessibility and phone width", () => {
  test("results with the share section: no axe violations in English and Albanian", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await reachResults(page);
    await expect(page.getByRole("link", { name: "Download" })).toBeVisible({ timeout: 15_000 });
    await axe(page);
    await remember(page).click();
    await expect(page.getByText("Saved in this browser")).toBeVisible();
    await axe(page);
    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(page.getByRole("heading", { name: "Ndaje rezultatin" })).toBeVisible();
    await axe(page);
  });

  test("/my-results empty, list and opened: no axe violations in English and Albanian", async ({
    page,
  }) => {
    await page.goto("/my-results");
    await expect(page.getByRole("heading", { name: "No saved results yet" })).toBeVisible();
    await axe(page);

    await saveTwo(page);
    await page.getByRole("contentinfo").getByRole("link", { name: "My results" }).click();
    await expect(rows(page)).toHaveCount(2);
    await axe(page);
    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(h1(page)).toHaveText("Rezultatet e mia");
    await axe(page);

    await page.getByRole("button", { name: "Fshi të gjitha" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await axe(page);
    await page.keyboard.press("Escape");

    await rows(page)
      .first()
      .getByRole("link", { name: /^Hap rezultatin e / })
      .click();
    await expect(page.getByText(/^Ruajtur më /)).toBeVisible();
    await axe(page);
  });

  test("results, /my-results and an opened result fit 360 px without horizontal scrolling", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await saveTwo(page);
    await expect(page.getByRole("link", { name: "Download" })).toBeVisible({ timeout: 15_000 });
    expect(await noHorizontalScroll(page)).toBe(true);
    await page.getByRole("contentinfo").getByRole("link", { name: "My results" }).click();
    await expect(rows(page)).toHaveCount(2);
    expect(await noHorizontalScroll(page)).toBe(true);
    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    expect(await noHorizontalScroll(page)).toBe(true);
    await rows(page).first().getByRole("link", { name: /^Hap / }).click();
    await expect(page.getByText(/^Ruajtur më /)).toBeVisible();
    expect(await noHorizontalScroll(page)).toBe(true);
  });
});
