/**
 * The app is light only (D-048). A dark device, and Chrome's forced dark mode, must not change a
 * single pixel: every page and the analyse flow are compared with a normal run, at phone and
 * desktop width. Screenshots are compared in memory and never saved.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";
import { answerQuiz, reachCalibration, WARM } from "./support/flow";
import * as photos from "./support/photos";

const MODES = ["normal", "dark device", "forced dark"] as const;
type Mode = (typeof MODES)[number];

const SIZES = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;

const SAVED_ID = "0123456789abcdef0123456789abcdef";
/** Made-up numbers, not a person's reading. */
const SAVED = [
  {
    v: 1,
    id: SAVED_ID,
    savedAt: "2026-12-20T10:00:00.000Z",
    undertone: "warm",
    depth: "medium",
    mstApprox: 5,
    confidence: 0.74,
    skin: { L: 62, a: 12, b: 20 },
    answers: { metal: "warm", veins: "warm" },
    notes: [],
  },
];

const PAGES = [
  "/",
  "/analyze",
  "/quiz",
  "/results",
  "/my-results",
  `/my-results#id=${SAVED_ID}`,
  `/my-results?id=${SAVED_ID}`,
  "/guide",
  "/about",
  "/faq",
  "/contact",
  "/no-such-page",
];

async function open(browser: Browser, mode: Mode, viewport: { width: number; height: number }) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
    colorScheme: mode === "normal" ? "light" : "dark",
  });
  await context.addInitScript((s) => localStorage.setItem("tm-results", JSON.stringify(s)), SAVED);
  const page = await context.newPage();
  if (mode === "forced dark") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setAutoDarkModeOverride", { enabled: true });
  }
  return page;
}

async function shot(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  return page.screenshot({ fullPage: true, animations: "disabled", caret: "hide" });
}

/** Compare by name, so a failure says which screen changed. */
function changed(normal: Map<string, Buffer>, other: Map<string, Buffer>) {
  return [...normal].filter(([name, png]) => !other.get(name)!.equals(png)).map(([name]) => name);
}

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
    for (const mode of MODES.slice(1)) {
      expect.soft(changed(runs.get("normal")!, runs.get(mode)!), mode).toEqual([]);
    }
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
    for (const mode of MODES.slice(1)) {
      expect.soft(changed(runs.get("normal")!, runs.get(mode)!), mode).toEqual([]);
    }
  });
}
