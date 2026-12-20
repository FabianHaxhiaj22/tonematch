/**
 * The live scan panel on /analyze (M7.5b, D-043) against the production build with the real
 * MediaPipe worker. Privacy checks: the panel's numbers (landmark points, region outlines,
 * sampled colours) are never stored, logged or sent, and go with the photo.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type ConsoleMessage, type Page } from "@playwright/test";
import { answerQuiz, CALIBRATE_TITLE, h1, WARM } from "./support/flow";
import * as photos from "./support/photos";
import { useDarkScheme } from "./support/theme";
import { ANALYSIS_DONE_TIMEOUT_MS } from "./support/timeouts";

const ANALYSIS_DONE = { timeout: ANALYSIS_DONE_TIMEOUT_MS };
const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The keys a saved result may have (src/lib/saved/schema.ts), and nothing else. */
const SAVED_KEYS = [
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

const panel = (page: Page) => page.getByTestId("scan-panel").filter({ visible: true });
const choose = (page: Page, photo: photos.TestPhoto, label = "Choose a photo") =>
  page.getByLabel(label).filter({ visible: true }).setInputFiles(photo);
const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

/** Hold every /models/* response until `release()`, so the panel stays on a stage. */
async function holdModels(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.context().route("**/models/**", async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

/**
 * Everything a page could have kept: localStorage, sessionStorage, IndexedDB databases and
 * Cache Storage names.
 */
const browserStorage = (page: Page) =>
  page.evaluate(async () => ({
    local: { ...localStorage },
    session: sessionStorage.length,
    indexedDb: (await indexedDB.databases()).map((d) => d.name),
    caches: await caches.keys(),
  }));

/**
 * A console line that looks like scan data: a run of many numbers (points, outlines or colours
 * printed as an array), a typed array, or the names of the scan fields.
 */
const LOOKS_LIKE_SCAN_DATA =
  /(-?\d+(\.\d+)?\s*,\s*){12,}|Float32Array|Uint16Array|landmark|\bpoints\b|\bedges\b|\bsamples\b|\bregions\b|"x"\s*:/i;

/** The last state of the scan panel the page showed (recorded by `recordScan`). */
type ScanSeen = {
  complete: boolean;
  steps: string[];
  log: string;
  text: string;
  meshProgress: string | null;
  swatches: number;
  dialScore: string | null;
  confidence: string | null;
  /** Every mesh progress value the overlay had. */
  meshValues: string[];
};

/** Record the scan panel's last state on every DOM change, before it gives way to the next screen. */
async function recordScan(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __scan: unknown };
    const meshValues = new Set<string>();
    new MutationObserver(() => {
      const panel = document.querySelector('[data-testid="scan-panel"]');
      if (!panel) return;
      const q = (sel: string) => panel.querySelector(sel);
      const mesh = q('[data-testid="scan-overlay"]')?.getAttribute("data-mesh-progress");
      if (mesh) meshValues.add(mesh);
      w.__scan = {
        meshValues: [...meshValues],
        complete: panel.hasAttribute("data-complete"),
        steps: [...panel.querySelectorAll('[data-testid="scan-steps"] li')].map((li) =>
          li.getAttribute("data-state"),
        ),
        log: q('[data-testid="scan-log"]')?.textContent ?? "",
        text: panel.textContent ?? "",
        meshProgress: q('[data-testid="scan-overlay"]')?.getAttribute("data-mesh-progress") ?? null,
        swatches: panel.querySelectorAll('[data-testid="scan-swatches"] li').length,
        dialScore: q('[data-testid="undertone-dial"]')?.getAttribute("data-score") ?? null,
        confidence:
          q('[data-testid="scan-reading"]')?.getAttribute("data-photo-confidence") ?? null,
      };
    }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("the scan plays on the fixture: steps, log, mesh, readings, then the white-paper step", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await recordScan(page);
  await page.goto("/analyze");
  await choose(page, photos.closeUp());
  await expect(h1(page)).toHaveText("Reading your colours");
  await expect(panel(page)).toBeVisible();
  await expect(page.getByTestId("scan-photo")).toHaveAttribute("src", /^blob:/);

  // It finishes on its own, and the next screen follows in the same frame, so what the panel
  // showed is recorded as it changes and checked afterwards.
  await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
  const seen = await page.evaluate(() => (window as unknown as { __scan: ScanSeen }).__scan);
  expect(seen.complete).toBe(true);
  expect(seen.steps.every((s) => s === "done")).toBe(true);
  expect(seen.log).toContain("1 face · 478 points placed");
  expect(seen.log).toMatch(/Head turn [+−]\d+° · tilt [+−]\d+°/);
  expect(seen.log).toMatch(/Forehead · \d+ skin pixels kept/);
  expect(seen.log).toMatch(/Skin colour · L\* [\d.]+ · a\* [\d.-]+ · b\* [\d.-]+/);
  expect(seen.meshProgress).toBe("1.00");
  expect(seen.swatches).toBe(3);
  // The dial shows the photo score, within the uncalibrated cap; the percentage is shown.
  const score = Number(seen.dialScore);
  expect(Math.abs(score)).toBeLessThanOrEqual(0.6);
  expect(seen.text).toContain(`${seen.confidence}%`);

  // Then the white-paper step, with the readings card above it.
  await expect(page.getByTestId("scan-summary")).toBeVisible();
  await expect(page.getByTestId("scan-summary").getByTestId("undertone-dial")).toHaveAttribute(
    "data-score",
    score.toFixed(3),
  );
});

test("'Skip animation' goes straight on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const release = await holdModels(page);
  await page.goto("/analyze");
  await choose(page, photos.closeUp());
  await page.getByRole("button", { name: "Skip animation" }).click();
  release();
  await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
});

test("with reduced motion the steps still advance and the mesh is drawn at once", async ({
  page,
}) => {
  await recordScan(page);
  await page.goto("/analyze");
  await choose(page, photos.closeUp());
  await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
  const seen = await page.evaluate(() => (window as unknown as { __scan: ScanSeen }).__scan);
  // Every step was shown and completed, and the mesh was never caught half drawn (no tween).
  expect(seen.complete).toBe(true);
  expect(seen.steps.every((s) => s === "done")).toBe(true);
  expect(seen.meshValues.every((v) => v === "0.00" || v === "1.00")).toBe(true);
  expect(seen.meshValues).toContain("1.00");
});

test("calibration re-settles the readings card on the corrected numbers", async ({ page }) => {
  await page.goto("/analyze");
  await choose(page, photos.withPaper());
  await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
  const factors = page.getByTestId("scan-summary").getByTestId("scan-factors");
  await expect(factors).toContainText("No white paper used");
  const img = page.getByRole("button", { name: /Your photo: tap the white paper/ }).locator("img");
  const box = (await img.boundingBox())!;
  await img.click({
    position: { x: photos.TAP.paper.x * box.width, y: photos.TAP.paper.y * box.height },
  });
  await expect(page.getByRole("button", { name: "Use these colours" })).toBeEnabled(ANALYSIS_DONE);
  await expect(factors).not.toContainText("No white paper used");
});

test.describe("privacy", () => {
  test("after Skip: no scan data on the page, nothing in any storage, nothing sent elsewhere", async ({
    page,
    baseURL,
  }) => {
    const foreign: string[] = [];
    page.on("request", (r) => {
      const url = r.url();
      if (!url.startsWith(`${baseURL}/`) && !/^(data|blob):/.test(url)) foreign.push(url);
    });
    await page.goto("/analyze");
    await choose(page, photos.closeUp());
    await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
    await page.getByRole("button", { name: "Skip: no paper in my photo" }).click();
    await expect(page).toHaveURL("/quiz");

    // The panel and its card are gone with the photo.
    await page.goBack();
    await expect(h1(page)).toHaveText("Your photo was analysed and removed");
    await expect(page.getByTestId("scan-panel")).toHaveCount(0);
    await expect(page.getByTestId("scan-summary")).toHaveCount(0);
    await expect(page.locator('img[src^="blob:"]')).toHaveCount(0);

    const stored = await browserStorage(page);
    for (const k of Object.keys(stored.local)) expect(["tm-results", "tm-theme"]).toContain(k);
    expect(stored.local["tm-results"]).toBeUndefined();
    expect(stored.session).toBe(0);
    expect(stored.indexedDb).toEqual([]);
    expect(stored.caches).toEqual([]);
    expect(foreign).toEqual([]);
  });

  test("a remembered result holds only the allowed numbers: no points, outlines or samples", async ({
    page,
  }) => {
    await page.goto("/analyze");
    await choose(page, photos.withPaper());
    await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
    const img = page
      .getByRole("button", { name: /Your photo: tap the white paper/ })
      .locator("img");
    const box = (await img.boundingBox())!;
    await img.click({
      position: { x: photos.TAP.paper.x * box.width, y: photos.TAP.paper.y * box.height },
    });
    await page.getByRole("button", { name: "Use these colours" }).click();
    await answerQuiz(page, WARM);
    await page.getByRole("link", { name: "See my results" }).click();
    await page.getByRole("button", { name: "Remember this result" }).click();
    await expect(page.getByText("Saved in this browser")).toBeVisible();

    const stored = await browserStorage(page);
    expect(Object.keys(stored.local)).toEqual(["tm-results"]);
    const raw = stored.local["tm-results"]!;
    expect(raw).not.toMatch(/landmark|points|edges|regions|samples|outline|angles|yaw|pitch|cast/i);
    const entries = JSON.parse(raw) as Record<string, unknown>[];
    expect(entries).toHaveLength(1);
    const entry = entries[0]!;
    expect(Object.keys(entry).sort()).toEqual(SAVED_KEYS);
    expect(Object.keys(entry.skin as object).sort()).toEqual(["L", "a", "b"]);
    expect(Object.values(entry.skin as object).every((v) => typeof v === "number")).toBe(true);
    // The only array is the note codes, all strings: no number arrays of any kind.
    for (const [k, v] of Object.entries(entry)) {
      if (Array.isArray(v)) {
        expect(k).toBe("notes");
        expect(v.every((x) => typeof x === "string")).toBe(true);
      }
    }
    expect(stored.session).toBe(0);
    expect(stored.indexedDb).toEqual([]);
  });

  test("nothing from the scan is written to the console", async ({ page }) => {
    const suspicious: string[] = [];
    const onConsole = (msg: ConsoleMessage) => {
      if (LOOKS_LIKE_SCAN_DATA.test(msg.text())) suspicious.push(`${msg.type()}: ${msg.text()}`);
    };
    page.on("console", onConsole);
    page.on("pageerror", (e) => {
      if (LOOKS_LIKE_SCAN_DATA.test(e.message)) suspicious.push(`pageerror: ${e.message}`);
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/analyze");
    await choose(page, photos.closeUp());
    await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
    await page.getByRole("button", { name: "Skip: no paper in my photo" }).click();
    await expect(page).toHaveURL("/quiz");
    expect(suspicious).toEqual([]);
  });
});

test.describe("accessibility and layout", () => {
  for (const scheme of ["light", "dark"] as const) {
    test(`the panel while loading, and the readings card: axe in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      const release = await holdModels(page);
      await page.goto("/analyze");
      if (scheme === "dark") await useDarkScheme(page);
      await choose(page, photos.closeUp());
      await expect(panel(page)).toBeVisible();
      await expect(page.getByRole("main").getByRole("status")).toContainText(
        "Loading the analysis tool",
      );
      await axe(page);
      release();
      await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
      await expect(page.getByTestId("scan-summary")).toBeVisible();
      await axe(page);
    });
  }

  test("in Albanian", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Shqip/ }).click();
    const release = await holdModels(page);
    await choose(page, photos.closeUp(), "Zgjidh një foto");
    await expect(h1(page)).toHaveText("Po lexojmë ngjyrat e tua");
    await axe(page);
    release();
    await expect(h1(page)).toHaveText("Korrigjo ngjyrat (opsionale)", ANALYSIS_DONE);
    await expect(page.getByTestId("scan-summary")).toContainText("Besueshmëria e fotos");
    await axe(page);
  });

  test("fits 360 px without horizontal scrolling, during the scan and after", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const release = await holdModels(page);
    await page.goto("/analyze");
    await choose(page, photos.closeUp());
    await expect(panel(page)).toBeVisible();
    expect(await noHorizontalScroll(page)).toBe(true);
    release();
    await expect(h1(page)).toHaveText(CALIBRATE_TITLE, ANALYSIS_DONE);
    expect(await noHorizontalScroll(page)).toBe(true);
  });
});
