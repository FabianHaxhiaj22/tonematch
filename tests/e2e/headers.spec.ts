/**
 * The security headers (SPEC §12, D-057) on the production build: they are sent, and the whole
 * app works under them with no Content Security Policy violation. `pnpm e2e` runs this in
 * Chromium; `pnpm e2e:browsers` also in Firefox and WebKit.
 *
 * The camera here is a canvas stream of the test portrait, because only Chromium has a fake
 * webcam: it exercises the app's live view and capture under the policy, not a real device
 * (camera.spec.ts covers Chromium's fake webcam, under the same headers).
 */
import { expect, test, type Page } from "@playwright/test";
import {
  WARM,
  analyseAndCalibrate,
  answerQuiz,
  h1,
  reachCalibration,
  tapPhoto,
} from "./support/flow";
import { showHeader } from "./support/header";
import * as photos from "./support/photos";

test.describe.configure({ timeout: 180_000 });
// The rest of the suite bypasses the policy (playwright.config.ts); these tests are about it.
test.use({ bypassCSP: false });

// TEMPORARY diagnosis: say why the worker failed.
test.beforeEach(async ({ page }) => {
  page.on("console", (m) => {
    if (/^diag |Content.Security|error/i.test(m.text())) console.log(m.text().slice(0, 400));
  });
  await page.addInitScript(() => {
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener("message", (e) => {
          if (e.data?.type === "error") console.log(`diag worker ${e.data.code} ${e.data.message}`);
        });
        this.addEventListener("error", (e) => console.log(`diag crash ${e.message}`));
      }
    };
  });
});

/** Collect every policy violation: the document's events, plus anything the console says. */
async function watchPolicy(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (/content.security.policy/i.test(m.text())) problems.push(m.text());
  });
  page.on("pageerror", (e) => {
    // WebKit's wording for a Next prefetch cancelled by leaving the page; it happens without the
    // policy too. A request the policy blocks raises a violation event, collected below.
    if (/\?_rsc=\S+ due to access control checks/.test(e.message)) return;
    problems.push(e.message);
  });
  await page.exposeFunction("reportViolation", (v: string) => problems.push(v));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      const w = window as unknown as { reportViolation: (v: string) => void };
      w.reportViolation(
        `${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}:${e.columnNumber}`,
      );
    });
  });
  return problems;
}

/** Replace the camera with a stream drawn from `jpeg`. */
async function stubCamera(page: Page, jpeg: Buffer) {
  await page.addInitScript(
    (src) => {
      const getUserMedia = async () => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d")!;
        const draw = () => ctx.drawImage(img, 0, 0);
        draw();
        setInterval(draw, 100);
        return canvas.captureStream(10);
      };
      const devices = navigator.mediaDevices ?? {};
      Object.defineProperty(devices, "getUserMedia", { value: getUserMedia, configurable: true });
      Object.defineProperty(navigator, "mediaDevices", { value: devices, configurable: true });
    },
    `data:image/jpeg;base64,${jpeg.toString("base64")}`,
  );
}

test("every response carries the security headers", async ({ request }) => {
  const home = await request.get("/");
  const script = /src="(\/_next\/static\/[^"]+\.js)"/.exec(await home.text())![1]!;
  for (const response of [home, await request.get("/analyze"), await request.get(script)]) {
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("connect-src 'self'");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["permissions-policy"]).toBe("camera=(self), microphone=(), geolocation=()");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(headers["x-powered-by"]).toBeUndefined();
  }
});

test("the policy stops a request to another origin, and the watcher sees it", async ({ page }) => {
  const problems = await watchPolicy(page);
  await page.goto("/");
  await page.evaluate(() => fetch("http://127.0.0.1:9/").catch(() => {}));
  await expect.poll(() => problems.join("\n")).toContain("connect-src");
});

test("upload, white paper, result, share card and language switch: no violation", async ({
  page,
}) => {
  const problems = await watchPolicy(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await analyseAndCalibrate(page);
  await answerQuiz(page, WARM);
  await page.getByRole("link", { name: "See my results" }).click();
  await expect(page).toHaveURL("/results");
  const share = page.getByRole("region", { name: "Share your result" });
  await expect(share.getByRole("img", { name: /^Preview of your result card: / })).toBeVisible({
    timeout: 30_000,
  });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("tonematch-result-story.png");
  await page.getByRole("button", { name: "Remember this result" }).click();
  await page.getByRole("link", { name: "My results" }).filter({ visible: true }).first().click();
  await expect(h1(page)).toHaveText("My results");
  await showHeader(page);
  await page.getByRole("button", { name: /Shqip/ }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "sq");
  expect(problems).toEqual([]);
});

test("every page loads without a violation", async ({ page }) => {
  const problems = await watchPolicy(page);
  for (const path of [
    "/",
    "/analyze",
    "/quiz",
    "/results",
    "/guide",
    "/about",
    "/faq",
    "/contact",
    "/my-results",
  ]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(h1(page)).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test("camera capture, full scan and white paper: no violation", async ({ page }) => {
  const problems = await watchPolicy(page);
  // Motion on, so the scan plays out as it does for visitors.
  await stubCamera(page, photos.withPaper().buffer);
  await page.goto("/analyze");
  await page.getByRole("button", { name: "Take a photo" }).filter({ visible: true }).click();
  const take = page.getByRole("button", { name: "Take the photo" }).filter({ visible: true });
  await expect(take).toBeEnabled({ timeout: 30_000 });
  await expect(page.getByTestId("camera-hint").filter({ visible: true })).not.toHaveText(
    /Getting the live tips ready|Starting the camera/,
    { timeout: 90_000 },
  );
  await take.click();
  await reachCalibration(page);
  await tapPhoto(page, photos.TAP.paper);
  await page.getByRole("button", { name: "Use these colours" }).click();
  await expect(page).toHaveURL("/quiz");
  await expect(h1(page)).toBeVisible();
  expect(problems).toEqual([]);
});
