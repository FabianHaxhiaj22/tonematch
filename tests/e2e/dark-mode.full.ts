/**
 * The full dark mode comparison: every page and the whole analyse flow, at phone and desktop
 * width. Too slow for every CI run: `pnpm build`, then `pnpm e2e:dark`.
 */
import { expect, test } from "@playwright/test";
import { expectSame, MODES, open, PAGES, shot, SIZES, type Mode } from "./support/dark";
import { answerQuiz, reachCalibration, WARM } from "./support/flow";
import * as photos from "./support/photos";

for (const size of SIZES) {
  test(`every page looks the same in the dark at ${size.width}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const runs = new Map<Mode, Map<string, Buffer>>();
    for (const mode of MODES) {
      const page = await open(browser, mode, size);
      const shots = new Map<string, Buffer>();
      for (const path of PAGES) {
        await page.goto("about:blank");
        await page.goto(path);
        await page.getByRole("contentinfo").waitFor();
        shots.set(path, await shot(page));
      }
      runs.set(mode, shots);
      await page.context().close();
    }
    expectSame(runs);
  });

  test(`the analyse flow looks the same in the dark at ${size.width}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const runs = new Map<Mode, Map<string, Buffer>>();
    for (const mode of MODES) {
      const page = await open(browser, mode, size);
      const shots = new Map<string, Buffer>();
      // Hold the model files so the scanning screen (a night surface) stays still.
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      await page.context().route("**/models/**", async (route) => {
        await gate;
        await route.continue();
      });
      await page.goto("/analyze");
      shots.set("choose", await shot(page));
      await page
        .getByLabel("Choose a photo")
        .filter({ visible: true })
        .setInputFiles(photos.closeUp());
      await expect(page.getByTestId("scan-panel").filter({ visible: true })).toBeVisible();
      await expect(page.getByRole("status").filter({ visible: true })).toContainText(/./);
      await page.waitForTimeout(9000); // past the "slow download" note, after which nothing changes
      shots.set("scanning", await page.screenshot({ animations: "disabled", caret: "hide" }));
      release();
      await reachCalibration(page);
      shots.set("white paper", await shot(page));
      await page.getByRole("button", { name: "Skip: no paper in my photo" }).click();
      await expect(page).toHaveURL("/quiz");
      shots.set("question", await shot(page));
      await answerQuiz(page, WARM);
      shots.set("answers", await shot(page));
      await page.getByRole("link", { name: "See my results" }).click();
      await expect(page.getByRole("link", { name: "Download" })).toBeVisible({ timeout: 15_000 });
      shots.set("result", await shot(page));
      runs.set(mode, shots);
      await page.context().close();
    }
    expectSame(runs);
  });
}
