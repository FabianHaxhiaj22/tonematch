/**
 * "Take a photo" and the white-paper step (M7, D-042) against the production build, with
 * Chromium's fake camera playing a video made at test time from the public-domain NASA portrait
 * with a sheet of "white paper" in the corner (support/fakeCamera.ts; playwright.config.ts runs
 * this file in the `camera` project). Every getUserMedia stream is recorded, so the tests can
 * check that the camera is off whenever it should be.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  CALIBRATE_TITLE,
  WARM,
  answerQuiz,
  calibrationPhoto,
  h1,
  reachCalibration,
  tapPhoto,
} from "./support/flow";
import * as photos from "./support/photos";
import { ANALYSIS_DONE_TIMEOUT_MS } from "./support/timeouts";
import { showHeader } from "./support/header";

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

/** Record every camera stream the page opens (window.__streams). */
async function recordStreams(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __streams: MediaStream[] };
    w.__streams = [];
    const devices = navigator.mediaDevices;
    if (!devices?.getUserMedia) return;
    const original = devices.getUserMedia.bind(devices);
    devices.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      w.__streams.push(stream);
      return stream;
    };
  });
}

/** How many camera streams were opened, and how many tracks are still live. */
const cameraState = (page: Page) =>
  page.evaluate(() => {
    const streams = (window as unknown as { __streams: MediaStream[] }).__streams;
    const tracks = streams.flatMap((s) => s.getTracks());
    return {
      streams: streams.length,
      live: tracks.filter((t) => t.readyState === "live").length,
      audio: tracks.filter((t) => t.kind === "audio").length,
    };
  });

/**
 * No horizontal scrolling. Polled: Chromium applies the media queries for a new viewport size a
 * frame after setViewportSize, so a check made at once can still see the wider layout.
 */
async function expectNoHorizontalScroll(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    )
    .toBe(true);
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" }).filter({ visible: true });
const hint = (page: Page) => page.getByTestId("camera-hint").filter({ visible: true });
const video = (page: Page) => page.getByLabel("Live view from your camera");

/** A page whose context has (or hasn't) been given the camera permission. */
async function newPage(browser: Browser, camera: boolean) {
  const context = await browser.newContext({ permissions: camera ? ["camera"] : [] });
  const page = await context.newPage();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await recordStreams(page);
  return page;
}

/** Open the camera on /analyze and wait until the video plays and a live hint has arrived. */
async function openCamera(page: Page) {
  await page.goto("/analyze");
  await button(page, "Take a photo").click();
  await expect(video(page)).toBeVisible();
  await expect
    .poll(() =>
      video(page).evaluate((v: HTMLVideoElement) => v.readyState >= 2 && v.videoWidth > 0),
    )
    .toBe(true);
  await expect(button(page, "Take the photo")).toBeEnabled();
  // The first hint arrives once the model has loaded in the worker.
  await expect(hint(page)).not.toHaveText(/Getting the live tips ready|Starting the camera/, {
    timeout: ANALYSIS_DONE_TIMEOUT_MS,
  });
}

test.describe("with the camera allowed", () => {
  let page: Page;
  test.beforeEach(async ({ browser }) => {
    page = await newPage(browser, true);
  });
  test.afterEach(async () => {
    await page.context().close();
  });

  test("capture → analysis → white paper → quiz → results; the camera is off after capture; same origin only", async ({
    baseURL,
  }) => {
    const foreign: string[] = [];
    page.on("request", (r) => {
      const url = r.url();
      if (!url.startsWith(`${baseURL}/`) && !/^(data|blob):/.test(url)) foreign.push(url);
    });

    await openCamera(page);
    expect(await cameraState(page)).toEqual({ streams: 1, live: 1, audio: 0 });
    await expect(page.getByTestId("face-oval")).toBeVisible();
    // The frame is the centred close-up of a studio portrait lit from one side: framed well, but
    // one cheek is darker (the analysis flags the same, as unevenLighting), so the hint asks to
    // face the window. The other hints are unit-tested (tests/unit/camera).
    await expect(hint(page)).toHaveText(
      "Face the window, so the light falls evenly on your face.",
      { timeout: ANALYSIS_DONE_TIMEOUT_MS },
    );

    await button(page, "Take the photo").click();
    expect(await cameraState(page)).toMatchObject({ live: 0 });

    // Same analysis as an upload, then the optional white-paper step.
    await reachCalibration(page);
    expect(await cameraState(page)).toMatchObject({ streams: 1, live: 0 });
    await tapPhoto(page, photos.TAP.paper);
    await expect(page.getByText("Before and after")).toBeVisible();
    await expect(page.getByRole("main").getByRole("status")).toContainText(
      "The colours are corrected.",
    );
    await button(page, "Use these colours").click();
    await expect(page).toHaveURL("/quiz");
    await expect(page.locator('img[src^="blob:"]')).toHaveCount(0);

    await answerQuiz(page, WARM);
    await page.getByRole("link", { name: "See my results" }).click();
    await expect(page).toHaveURL("/results");
    await expect(
      page
        .getByText("Colours corrected with the white paper you tapped.")
        .filter({ visible: true }),
    ).toBeVisible();
    const percent = Number(await page.locator("[data-percent]").getAttribute("data-percent"));
    expect(percent).toBeGreaterThan(0);

    expect(foreign).toEqual([]);
    expect(await cameraState(page)).toEqual({ streams: 1, live: 0, audio: 0 });
  });

  test("leaving the page turns the camera off", async () => {
    await openCamera(page);
    await showHeader(page);
    await page.getByRole("link", { name: "ToneMatch" }).click();
    await expect(page).toHaveURL("/");
    await expect.poll(async () => (await cameraState(page)).live).toBe(0);
  });

  test("'Close the camera' turns it off and the upload still works", async () => {
    await openCamera(page);
    await button(page, "Close the camera").click();
    expect(await cameraState(page)).toMatchObject({ live: 0 });
    await page
      .getByLabel("Choose a photo")
      .filter({ visible: true })
      .setInputFiles(photos.closeUp());
    await reachCalibration(page);
  });

  test("on a phone the whole camera view, capture button included, opens on screen", async () => {
    for (const size of [
      { width: 390, height: 664 },
      { width: 375, height: 553 },
    ]) {
      await page.setViewportSize(size);
      await openCamera(page);
      // Not exactly 1: the frame's size is a fraction of a pixel off.
      await expect(video(page)).toBeInViewport({ ratio: 0.99 });
      await expect(page.getByTestId("face-oval")).toBeInViewport({ ratio: 1 });
      await expect(button(page, "Take the photo")).toBeInViewport({ ratio: 1 });
      // Right under the oval, never on it.
      const oval = (await page.getByTestId("face-oval").boundingBox())!;
      const capture = (await button(page, "Take the photo").boundingBox())!;
      const gap = capture.y - (oval.y + oval.height);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThan(40);
    }
  });

  test("camera view: axe in English and Albanian; no horizontal scrolling at 360 px", async () => {
    await openCamera(page);
    await axe(page);
    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(button(page, "Bëj foton")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Përdor kamerën" })).toBeVisible();
    await axe(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expectNoHorizontalScroll(page);
  });
});

test.describe("with the camera blocked", () => {
  test("a friendly message, the upload still works, no camera stays on", async ({ browser }) => {
    const page = await newPage(browser, false);
    await page.goto("/analyze");
    await button(page, "Take a photo").click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Camera access is blocked" }),
    ).toBeVisible();
    await expect(button(page, "Try the camera again")).toBeVisible();
    expect(await cameraState(page)).toMatchObject({ live: 0 });
    await axe(page);
    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Qasja te kamera është e bllokuar" }),
    ).toBeVisible();
    await axe(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expectNoHorizontalScroll(page);

    await page
      .getByLabel("Zgjidh një foto")
      .filter({ visible: true })
      .setInputFiles(photos.closeUp());
    await expect(h1(page)).toHaveText("Korrigjo ngjyrat (opsionale)", {
      timeout: ANALYSIS_DONE_TIMEOUT_MS,
    });
    await page.context().close();
  });
});

test.describe("the white-paper step (uploaded photo)", () => {
  let page: Page;
  test.beforeEach(async ({ browser }) => {
    page = await newPage(browser, false);
    await page.goto("/analyze");
    await page
      .getByLabel("Choose a photo")
      .filter({ visible: true })
      .setInputFiles(photos.withPaper());
    await reachCalibration(page);
  });
  test.afterEach(async () => {
    await page.context().close();
  });

  test("refuses the face, a dark card and glare with friendly messages; skip goes on", async () => {
    const status = page.getByRole("main").getByRole("status");
    await tapPhoto(page, photos.TAP.face);
    await expect(status).toContainText("That's your face. Tap the white paper instead.");
    await tapPhoto(page, photos.TAP.dark);
    await expect(status).toContainText("That spot is too dark to use as white.");
    await tapPhoto(page, photos.TAP.glare);
    await expect(status).toContainText("That spot is so bright that its colour is lost.");
    await expect(button(page, "Use these colours")).toBeDisabled();
    await button(page, "Skip: no paper in my photo").click();
    await expect(page).toHaveURL("/quiz");
  });

  test("a stray tap: Skip keeps its place and gives an uncalibrated result; Undo disables Use", async () => {
    // Bug found on 2026-12-20 (D-046): after an accepted tap the primary button turned into
    // "Use these colours" where "Skip this step" had been. Now Skip never changes.
    const skip = button(page, "Skip: no paper in my photo");
    const use = button(page, "Use these colours");
    // Where Use sits relative to Skip (the before/after appears above both, moving them together).
    const offset = async () => {
      const [s, u] = [(await skip.boundingBox())!, (await use.boundingBox())!];
      return { x: u.x - s.x, y: u.y - s.y };
    };
    const before = await offset();
    expect(before.y).toBe(0); // one row, Use to the right of Skip
    expect(before.x).toBeGreaterThan(0);
    await expect(use).toBeDisabled();
    await tapPhoto(page, photos.TAP.paper);
    await expect(use).toBeEnabled();
    expect(await offset()).toEqual(before);
    await expect(skip).toHaveText("Skip: no paper in my photo");

    await button(page, "Undo, I didn't mean to tap").click();
    await expect(use).toBeDisabled();
    await expect(page.getByText("Before and after")).toHaveCount(0);

    await tapPhoto(page, photos.TAP.paper);
    await expect(use).toBeEnabled();
    await skip.click();
    await expect(page).toHaveURL("/quiz");
    await answerQuiz(page, WARM);
    await page.getByRole("link", { name: "See my results" }).click();
    await expect(page).toHaveURL("/results");
    await expect(
      page.getByText("Up to 85% without white-paper calibration.").filter({ visible: true }),
    ).toBeVisible();
    await expect(page.getByText("Colours corrected with the white paper you tapped.")).toHaveCount(
      0,
    );
  });

  test("works with the keyboard: arrow keys move the marker, Enter checks it", async () => {
    const photo = calibrationPhoto(page);
    await photo.focus();
    // From the centre (0.5, 0.5) to the paper (~0.16, 0.84): 9 steps of 4% left, 9 down.
    for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowLeft");
    for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Before and after")).toBeVisible();
  });

  test("calibration view: axe in English and Albanian; no horizontal scrolling at 360 px", async () => {
    await tapPhoto(page, photos.TAP.paper);
    await expect(page.getByText("Before and after")).toBeVisible();
    await axe(page);
    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(h1(page)).toHaveText("Korrigjo ngjyrat (opsionale)");
    await axe(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expectNoHorizontalScroll(page);
  });

  test("the heading is focused and names the step", async () => {
    await expect(h1(page)).toHaveText(CALIBRATE_TITLE);
    await expect(h1(page)).toBeFocused();
  });
});
