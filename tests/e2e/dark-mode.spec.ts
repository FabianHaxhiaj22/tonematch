/**
 * The app is light only (D-048, D-060). A dark device, and Chrome's forced dark mode, must not
 * change a single pixel. This is the short version that runs with every `pnpm e2e`: the landing,
 * the scan and a result at phone width. `pnpm e2e:dark` compares every page and the whole analyse
 * flow at two widths (dark-mode.full.ts).
 */
import { expect, test } from "@playwright/test";
import { expectSame, MODES, open, SAVED_ID, shot, SIZES, type Mode } from "./support/dark";
import * as photos from "./support/photos";

test("the check works: forced dark does change a page that doesn't opt out", async ({
  browser,
}) => {
  const shots = [];
  for (const mode of ["normal", "forced dark"] as const) {
    const page = await open(browser, mode, SIZES[0]);
    await page.setContent("<body style='background:#fff;color:#000'><h1>Control</h1></body>");
    shots.push(await page.screenshot());
    await page.context().close();
  }
  expect(shots[0]!.equals(shots[1]!)).toBe(false);
});

test("says it is light only, with a light browser bar", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "only light");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#ffffff");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toMatch(
    /^(only light|light only)$/,
  );
});

test("night surfaces keep dark form fields and scrollbars", async ({ page }) => {
  for (const path of ["/", "/about"]) {
    await page.goto(path);
    const schemes = await page
      .locator(".tm-night")
      .evaluateAll((all) =>
        all.flatMap((night) =>
          [night, ...night.querySelectorAll("*")].map((el) => getComputedStyle(el).colorScheme),
        ),
      );
    expect(schemes.length).toBeGreaterThan(0);
    expect([...new Set(schemes)], path).toEqual(["dark"]);
  }
});

test("the landing, the scan and a result look the same in the dark", async ({ browser }) => {
  const runs = new Map<Mode, Map<string, Buffer>>();
  for (const mode of MODES) {
    const page = await open(browser, mode, SIZES[0]);
    const shots = new Map<string, Buffer>();
    await page.goto("/");
    shots.set("landing", await shot(page));
    await page.goto(`/my-results#id=${SAVED_ID}`);
    await expect(page.getByRole("link", { name: "Download" })).toBeVisible({ timeout: 15_000 });
    shots.set("result", await shot(page));
    // The model files never arrive, so the scanning screen (a night surface) stays still.
    await page.clock.install();
    await page.context().route("**/models/**", () => {});
    await page.goto("/analyze");
    await page
      .getByLabel("Choose a photo")
      .filter({ visible: true })
      .setInputFiles(photos.closeUp());
    await expect(page.getByTestId("scan-panel").filter({ visible: true })).toBeVisible();
    await page.clock.fastForward(9_000); // past the "slow download" note
    shots.set("scanning", await page.screenshot({ animations: "disabled", caret: "hide" }));
    runs.set(mode, shots);
    await page.context().close();
  }
  expectSame(runs);
});
