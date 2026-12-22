/**
 * The share card (M6c) on /results, with the real MediaPipe flow: both PNG sizes download with
 * the right dimensions, and Share appears only when the browser can share files.
 */
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { reachResults } from "./support/flow";
import { showHeader } from "./support/header";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Width and height from a PNG's IHDR chunk (bytes 16–23, big-endian), after checking the signature. */
function pngSize(bytes: Buffer) {
  expect([...bytes.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
  expect(bytes.subarray(12, 16).toString("ascii")).toBe("IHDR");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

async function downloadCard(page: Page) {
  const link = page.getByRole("link", { name: "Download" });
  await expect(link).toBeVisible({ timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), link.click()]);
  return { name: download.suggestedFilename(), bytes: await readFile((await download.path())!) };
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("downloads the Story (1080 × 1920) and Square (1080 × 1080) cards as PNG", async ({
  page,
}) => {
  await reachResults(page);
  const section = page.getByRole("region", { name: "Share your result" });
  await expect(section.getByRole("radio", { name: /Story/ })).toBeChecked();
  await expect(section.getByRole("img", { name: /^Preview of your result card: / })).toBeVisible({
    timeout: 15_000,
  });

  const story = await downloadCard(page);
  expect(story.name).toBe("tonematch-result-story.png");
  expect(pngSize(story.bytes)).toEqual({ width: 1080, height: 1920 });

  await section.getByRole("radio", { name: /Square/ }).check();
  await expect(section.locator("img[data-card-size=square]")).toBeVisible({ timeout: 15_000 });
  const square = await downloadCard(page);
  expect(square.name).toBe("tonematch-result-square.png");
  expect(pngSize(square.bytes)).toEqual({ width: 1080, height: 1080 });
});

test("Share is hidden when the browser can't share files", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => false, configurable: true });
  });
  await reachResults(page);
  await expect(page.getByRole("link", { name: "Download" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("button", { name: "Share" })).toHaveCount(0);
});

test("Share is shown when it can, sends the PNG, and a cancelled sheet is ignored", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __shared: { name: string; type: string; title?: string }[] };
    w.__shared = [];
    Object.defineProperty(navigator, "canShare", {
      value: (data?: ShareData) => !!data?.files?.length,
      configurable: true,
    });
    Object.defineProperty(navigator, "share", {
      value: async (data: ShareData) => {
        for (const f of data.files ?? [])
          w.__shared.push({ name: f.name, type: f.type, title: data.title });
        throw new DOMException("Share canceled", "AbortError");
      },
      configurable: true,
    });
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await reachResults(page);
  const share = page.getByRole("button", { name: "Share" });
  await expect(share).toBeVisible({ timeout: 15_000 });
  await share.click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __shared: unknown[] }).__shared))
    .toEqual([
      { name: "tonematch-result-story.png", type: "image/png", title: "My ToneMatch result" },
    ]);
  // Still on the results, nothing thrown.
  await expect(share).toBeVisible();
  expect(errors).toEqual([]);
});

test("the card follows the page language", async ({ page }) => {
  await reachResults(page);
  await showHeader(page);
  await page.getByRole("button", { name: /Shqip/ }).click();
  const section = page.getByRole("region", { name: "Ndaje rezultatin" });
  await expect(
    section.getByRole("img", { name: /^Pamje paraprake e kartës së rezultatit: / }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(section.getByRole("link", { name: "Shkarko" })).toBeVisible();
});
