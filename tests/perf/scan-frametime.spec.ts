/**
 * Frame times on /analyze while the scan panel plays (M7.5b), with the CPU slowed 4× through the
 * Chrome DevTools Protocol. REPORT ONLY: it prints the numbers and never fails on them, and it
 * is not part of `pnpm e2e` or CI (a timing gate would be flaky on shared runners, cf. R-008).
 * Run it locally with `pnpm perf:scan` after `pnpm build`; record the numbers in DECISIONS.
 */
import { expect, test } from "@playwright/test";
import * as photos from "../e2e/support/photos";
import { ANALYSIS_DONE_TIMEOUT_MS } from "../e2e/support/timeouts";

/** CPU slowdown, as in the plan ("4× CPU throttling"). */
const CPU_THROTTLE_RATE = 4;

test("scan panel frame times with 4× CPU throttling (report only)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/analyze");
  // Warm the model cache first, so the measured run is the scan, not the download.
  await page.getByLabel("Choose a photo").filter({ visible: true }).setInputFiles(photos.closeUp());
  await expect(page.getByRole("button", { name: "Skip: no paper in my photo" })).toBeVisible({
    timeout: ANALYSIS_DONE_TIMEOUT_MS,
  });
  await page.getByRole("button", { name: "Choose another photo" }).click();

  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE_RATE });
  await page.evaluate(() => {
    const w = window as unknown as { __frames: number[]; __stop: boolean };
    w.__frames = [];
    w.__stop = false;
    let last = performance.now();
    const tick = (t: number) => {
      w.__frames.push(t - last);
      last = t;
      if (!w.__stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.getByLabel("Choose a photo").filter({ visible: true }).setInputFiles(photos.closeUp());
  // The scan has played when the white-paper step replaces it.
  await expect(page.getByTestId("scan-panel")).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip: no paper in my photo" })).toBeVisible({
    timeout: ANALYSIS_DONE_TIMEOUT_MS,
  });
  const frames = await page.evaluate(() => {
    const w = window as unknown as { __frames: number[]; __stop: boolean };
    w.__stop = true;
    return w.__frames.slice(1);
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  const sorted = [...frames].sort((a, b) => a - b);
  const pct = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]!;
  const report = {
    cpuThrottle: `${CPU_THROTTLE_RATE}x`,
    frames: frames.length,
    medianMs: Number(pct(0.5).toFixed(1)),
    p95Ms: Number(pct(0.95).toFixed(1)),
    maxMs: Number(sorted.at(-1)!.toFixed(1)),
    over50Ms: frames.filter((f) => f > 50).length,
  };
  console.log(`scan frame times: ${JSON.stringify(report)}`);
  test.info().annotations.push({ type: "frame-times", description: JSON.stringify(report) });
});
