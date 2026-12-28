/**
 * The privacy promise, checked against the production build with the fake camera (the file name
 * puts it in the `camera` project): no request made from opening the camera to the end of the
 * white-paper step carries anything, the camera is off, and the photo is released on every way
 * out. A photo counts as held while an object URL made for an image has not been revoked.
 */
import { expect, test, type Page, type Request } from "@playwright/test";
import { answerQuiz, h1, reachCalibration, tapPhoto, WARM } from "./support/flow";
import { showHeader } from "./support/header";
import * as photos from "./support/photos";
import { ANALYSIS_DONE_TIMEOUT_MS } from "./support/timeouts";

type Probe = { __streams: MediaStream[]; __made: number; __held: Set<string> };

test.beforeEach(async ({ context, page }) => {
  await context.grantPermissions(["camera"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const w = window as unknown as Probe;
    w.__streams = [];
    w.__made = 0;
    w.__held = new Set();
    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      if (blob instanceof Blob && blob.type.startsWith("image/")) {
        w.__made++;
        w.__held.add(url);
      }
      return url;
    };
    URL.revokeObjectURL = (url) => {
      w.__held.delete(url);
      revoke(url);
    };
    const devices = navigator.mediaDevices;
    const original = devices.getUserMedia.bind(devices);
    devices.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      w.__streams.push(stream);
      return stream;
    };
  });
});

const state = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as Probe;
    const tracks = w.__streams.flatMap((s) => s.getTracks());
    return {
      cameraLive: tracks.filter((t) => t.readyState === "live").length,
      photosMade: w.__made,
      photosHeld: w.__held.size,
    };
  });
const released = (page: Page) =>
  expect.poll(() => state(page)).toMatchObject({ cameraLive: 0, photosHeld: 0 });

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).filter({ visible: true });
const header = (page: Page) => page.getByRole("link", { name: "ToneMatch" });

/** From the home page to /analyze by a link, so Back stays inside the app. */
async function toAnalyze(page: Page) {
  await page.goto("/");
  await page.locator('main a[href="/analyze"]').filter({ visible: true }).first().click();
  await expect(page).toHaveURL("/analyze");
}

async function openCamera(page: Page) {
  await button(page, "Take a photo").click();
  await expect(button(page, "Take the photo")).toBeEnabled({ timeout: ANALYSIS_DONE_TIMEOUT_MS });
  expect((await state(page)).cameraLive).toBe(1);
}

/** Capture with the camera and wait for the white-paper step, which holds the photo. */
async function capture(page: Page) {
  await openCamera(page);
  await button(page, "Take the photo").click();
  expect((await state(page)).cameraLive).toBe(0);
  await reachCalibration(page);
  expect(await state(page)).toMatchObject({ photosMade: 1, photosHeld: 1 });
}

/** Headers a browser or Next's router sends by itself. Anything else would be the app's doing. */
const PLAIN_HEADERS = new Set([
  "accept",
  "accept-encoding",
  "accept-language",
  "cache-control",
  "connection",
  "host",
  "if-modified-since",
  "if-none-match",
  "next-router-prefetch",
  "next-router-segment-prefetch",
  "next-router-state-tree",
  "next-url",
  "origin",
  "pragma",
  "priority",
  "range",
  "referer",
  "rsc",
  "sec-ch-ua",
  "sec-ch-ua-mobile",
  "sec-ch-ua-platform",
  "sec-fetch-dest",
  "sec-fetch-mode",
  "sec-fetch-site",
  "sec-fetch-user",
  "upgrade-insecure-requests",
  "user-agent",
]);

/** The only places the flow may ask for: pages, the app's own files and the face model. */
const PATHS =
  /^\/(|analyze|quiz|results|my-results|guide|about|faq|contact|_next\/.+|models\/.+|icon\.svg|apple-icon\.png|favicon\.ico)$/;

/** Why a request could be carrying something; empty for a plain request for a known file. */
async function problems(r: Request, origin: string): Promise<string[]> {
  const found: string[] = [];
  if (/^(data|blob):/.test(r.url())) return found; // stays in the browser
  const url = new URL(r.url());
  if (url.origin !== origin) found.push("another origin");
  if (r.method() !== "GET") found.push(r.method());
  if (r.postDataBuffer() !== null) found.push("has a body");
  if (!PATHS.test(url.pathname)) found.push("unknown path");
  // Next adds `_rsc` to page data and a content hash to the icons.
  const keys = [...url.searchParams.keys()];
  if (keys.some((k) => k !== "_rsc" && !/^(apple-)?icon\.[\w-]+\.(svg|png)$/.test(k))) {
    found.push("query");
  }
  if ((url.searchParams.get("_rsc") ?? "").length > 16) found.push("long _rsc");
  if (url.hash) found.push("fragment");
  for (const name of Object.keys(await r.allHeaders())) {
    if (!name.startsWith(":") && !PLAIN_HEADERS.has(name)) found.push(`header ${name}`);
  }
  return found.map((f) => `${f}: ${r.method()} ${r.url()}`);
}

test("camera capture and white-paper step: no request carries anything", async ({
  context,
  page,
  baseURL,
}, info) => {
  const requests: Request[] = [];
  const sockets: string[] = [];
  context.on("request", (r) => requests.push(r)); // the page's and its worker's
  page.on("websocket", (s) => sockets.push(s.url()));

  await toAnalyze(page);
  await openCamera(page);
  await button(page, "Take the photo").click();
  await reachCalibration(page);
  await tapPhoto(page, photos.TAP.paper);
  await expect(page.getByText("Before and after")).toBeVisible();
  await button(page, "Use these colours").click();
  await expect(page).toHaveURL("/quiz");
  await page.waitForLoadState("networkidle");

  expect(requests.some((r) => r.url().includes("/models/"))).toBe(true);
  const origin = new URL(baseURL!).origin;
  const found = (await Promise.all(requests.map((r) => problems(r, origin)))).flat();
  expect(found).toEqual([]);
  expect(sockets).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  await info.attach("requests", {
    body: requests.map((r) => `${r.method()} ${r.url()}`).join("\n"),
    contentType: "text/plain",
  });

  // The check works: a request that does carry something is reported.
  requests.length = 0;
  await page.evaluate(() => fetch("/quiz?skin=1", { method: "POST", body: "L=62" }));
  expect((await problems(requests[0]!, origin)).length).toBeGreaterThan(0);
});

test("released after finishing the white-paper step", async ({ page }) => {
  await toAnalyze(page);
  await capture(page);
  await tapPhoto(page, photos.TAP.paper);
  await button(page, "Use these colours").click();
  await expect(page).toHaveURL("/quiz");
  await released(page);
});

test("released after skipping it", async ({ page }) => {
  await toAnalyze(page);
  await capture(page);
  await button(page, "Skip: no paper in my photo").click();
  await expect(page).toHaveURL("/quiz");
  await released(page);
});

test("released by 'Choose another photo'", async ({ page }) => {
  await toAnalyze(page);
  await capture(page);
  await button(page, "Choose another photo").click();
  await expect(h1(page)).toHaveText("Choose a photo");
  await released(page);
});

test("released on leaving the page", async ({ page }) => {
  await toAnalyze(page);
  await openCamera(page);
  await showHeader(page);
  await header(page).click();
  await released(page);
  await page.locator('main a[href="/analyze"]').filter({ visible: true }).first().click();
  await capture(page);
  await header(page).click();
  await expect(page).toHaveURL("/");
  await released(page);
});

test("released by the browser's Back button", async ({ page }) => {
  await toAnalyze(page);
  await openCamera(page);
  await page.goBack();
  await expect(page).toHaveURL("/");
  await released(page);
  await page.goForward();
  await capture(page);
  await page.goBack();
  await expect(page).toHaveURL("/");
  await released(page);
});

test("released after 'Start again'", async ({ page }) => {
  await toAnalyze(page);
  await capture(page);
  await button(page, "Skip: no paper in my photo").click();
  await answerQuiz(page, WARM);
  await button(page, "Start again").click();
  await released(page);
});

/** Hold the face model, so a scan stays running until `release()`. */
async function holdModels(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.context().route("**/models/**", async (route) => {
    await gate;
    await route.continue().catch(() => {}); // the worker that asked may be gone
  });
  return release;
}

/** Start a scan with the camera that can't finish until released. */
async function startHeldScan(page: Page) {
  const release = await holdModels(page);
  await button(page, "Take a photo").click();
  await expect(button(page, "Take the photo")).toBeEnabled();
  await button(page, "Take the photo").click();
  await expect(page.getByTestId("scan-panel").filter({ visible: true })).toBeVisible();
  expect(await state(page)).toMatchObject({ cameraLive: 0, photosHeld: 1 });
  return release;
}

/** Released at once, and nothing that arrives afterwards brings the photo or a result back. */
async function stayedReleased(page: Page, release: () => void) {
  await released(page);
  release();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2000);
  expect(await state(page)).toMatchObject({ photosHeld: 0 });
}

/** Back on /analyze the picker is there: no result, no white-paper step, no open camera. */
async function startsAfresh(page: Page) {
  await expect(h1(page)).toHaveText("Choose a photo");
  await expect(button(page, "Take a photo")).toBeVisible();
  await expect(button(page, "Take the photo")).toHaveCount(0);
}

test("scan running: the Back button, to another step of the flow", async ({ page }) => {
  // Visit the questions first, so Back from /analyze lands on another step of the flow.
  await page.goto("/quiz");
  await page.locator('a[href="/analyze"]').filter({ visible: true }).first().click();
  await expect(page).toHaveURL("/analyze");
  const release = await startHeldScan(page);
  await page.goBack();
  await expect(page).toHaveURL("/quiz");
  await stayedReleased(page, release);
  await page.goForward();
  await startsAfresh(page);
});

test("scan running: a menu link", async ({ page }) => {
  await toAnalyze(page);
  const release = await startHeldScan(page);
  await showHeader(page);
  await page.locator('header a[href="/about"]').filter({ visible: true }).click();
  await expect(page).toHaveURL("/about");
  await stayedReleased(page, release);
  await page.goBack();
  await startsAfresh(page);
});

test("closing the camera while a live check is still running", async ({ page }) => {
  await toAnalyze(page);
  const release = await holdModels(page);
  await button(page, "Take a photo").click();
  await expect(button(page, "Take the photo")).toBeEnabled();
  await button(page, "Close the camera").click();
  await stayedReleased(page, release);
  expect(await state(page)).toMatchObject({ cameraLive: 0, photosMade: 0 });
  await startsAfresh(page);
});

test("leaving with the camera open and coming back shows the starting view", async ({ page }) => {
  await toAnalyze(page);
  await openCamera(page);
  await showHeader(page);
  await header(page).click();
  await expect(page).toHaveURL("/");
  await page.goBack();
  await startsAfresh(page);
  await released(page);
});

test("scan running: 'Choose another photo'", async ({ page }) => {
  await page.clock.install();
  await toAnalyze(page);
  const release = await startHeldScan(page);
  // The button appears once a scan has run for too long.
  await page.clock.fastForward(61_000);
  await button(page, "Choose another photo").click();
  await page.clock.resume();
  await stayedReleased(page, release);
  await startsAfresh(page);
});
