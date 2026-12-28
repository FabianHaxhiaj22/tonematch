/**
 * Phones: a touch screen, real swipes and small screens (the sizes are what is left with the
 * browser's bars showing). The camera view's fit is in camera.spec.ts, which has a fake camera.
 */
import { devices, expect, test, type Locator, type Page } from "@playwright/test";
import { WARM, analysePhoto, reachCalibration, tapPhoto } from "./support/flow";
import * as photos from "./support/photos";

const PHONE = { width: 390, height: 664 };
const SMALL_PHONE = { width: 375, height: 553 };
const SMALLEST = { width: 320, height: 568 };
/** A Galaxy S23 with Chrome's bars showing. */
const S23 = { width: 360, height: 586 };
const LARGE_PHONE = { width: 412, height: 770 };

const { userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
test.use({ userAgent, deviceScaleFactor, isMobile, hasTouch, viewport: PHONE });

const ID = "0123456789abcdef0123456789abcdef";
const SAVED = [
  {
    v: 1,
    id: ID,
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

/** Drag a finger from one point to another, as a real touch the browser can turn into a scroll. */
async function swipe(
  page: Page,
  from: { x: number; y: number },
  by: { x?: number; y?: number },
  steps = 15,
) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", k: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        type === "touchEnd" ? [] : [{ x: from.x + (by.x ?? 0) * k, y: from.y + (by.y ?? 0) * k }],
    });
  await touch("touchStart", 0);
  for (let i = 1; i <= steps; i++) await touch("touchMove", i / steps);
  await touch("touchEnd", 1);
  await cdp.detach();
}

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/** Wait until the page has stopped moving: a touch during a fling only stops the fling. */
const scrollEnd = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        let last = window.scrollY;
        let still = 0;
        const frame = () => {
          still = window.scrollY === last ? still + 1 : 0;
          last = window.scrollY;
          if (still >= 10) done();
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }),
  );

/** Put an element's middle at the middle of the screen. */
const centre = (el: Locator) =>
  el.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));

for (const size of [PHONE, SMALL_PHONE]) {
  test(`the landing page's button is on the first screen at ${size.width} × ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Start your scan" }).first()).toBeInViewport({
      ratio: 1,
    });
  });
}

/** Does every one of these stay inside the screen's sides, and apart from the others? */
async function expectApart(page: Page, labels: Locator) {
  const boxes = await labels.evaluateAll((els) =>
    els.map((el) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return { left, right, top, bottom, name: el.textContent };
    }),
  );
  expect(boxes).toHaveLength(3);
  const width = page.viewportSize()!.width;
  for (const [i, a] of boxes.entries()) {
    expect(a.left, `${a.name} is cut off on the left`).toBeGreaterThanOrEqual(0);
    expect(a.right, `${a.name} is cut off on the right`).toBeLessThanOrEqual(width);
    for (const b of boxes.slice(i + 1)) {
      const apart =
        a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      expect(apart, `${a.name} and ${b.name} overlap`).toBe(true);
    }
  }
}

for (const size of [SMALLEST, SMALL_PHONE, S23, PHONE, LARGE_PHONE]) {
  for (const lang of ["en", "sq"] as const) {
    test(`the landing face fills its room at ${size.width} × ${size.height}, ${lang}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      if (lang === "sq") {
        await page.getByRole("button", { name: /Shqip/ }).tap();
        await expect(page.locator("html")).toHaveAttribute("lang", "sq");
      }
      const hero = page.locator("section[aria-labelledby=hero-title]");
      const box = async (el: Locator) => (await el.boundingBox())!;
      const face = await box(hero.locator("svg g").first());
      const title = await box(hero.getByRole("heading"));
      const button = hero.getByRole("link");
      await expect(button).toBeInViewport({ ratio: 1 });
      // About a third of the screen, with little empty space around it and nothing covered.
      expect(face.height / size.height).toBeGreaterThan(0.3);
      const above = face.y - (title.y + title.height);
      const below = (await box(button)).y - (face.y + face.height);
      for (const gap of [above, below]) {
        expect(gap).toBeGreaterThanOrEqual(8);
        expect(gap).toBeLessThanOrEqual(40);
      }
      await expectApart(page, hero.locator(".tm-pop > span:last-child"));
    });
  }
}

for (const size of [SMALLEST, S23, LARGE_PHONE]) {
  test(`the names on the scan stay apart and whole at ${size.width} × ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto("/analyze");
    await page.getByRole("button", { name: /Shqip/ }).tap(); // the longer names
    await expect(page.locator("html")).toHaveAttribute("lang", "sq");
    await page.locator("input[type=file]").first().setInputFiles(photos.tall());
    const names = page.getByTestId("region-tags").locator("span");
    await expect(names.last()).toHaveCSS("opacity", "1", { timeout: 30_000 });
    await expectApart(page, names);
  });
}

for (const [name, path] of [
  ["landing", "/"],
  ["guide", "/guide"],
] as const) {
  test(`${name}: scrolling past a slider doesn't change it; dragging sideways does`, async ({
    page,
  }) => {
    // No hint wiggle, which would move the comparison by itself.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const slider = page.getByRole("slider").first();
    await centre(slider);
    const value = await slider.inputValue();
    const box = (await slider.boundingBox())!;
    const start = { x: box.x + box.width * 0.85, y: box.y + box.height / 2 };

    const before = await scrollY(page);
    await swipe(page, start, { y: -200 });
    await expect.poll(() => scrollY(page)).toBeGreaterThan(before + 50);
    await expect(slider).toHaveValue(value);

    await scrollEnd(page);
    await centre(slider);
    await scrollEnd(page);
    await swipe(page, start, { x: -box.width * 0.6 });
    await expect(slider).not.toHaveValue(value);
  });
}

test("the header leaves again on scroll down after the language was tapped", async ({ page }) => {
  await page.goto("/faq");
  await page.getByRole("button", { name: /Shqip/ }).tap();
  await expect(page.locator("html")).toHaveAttribute("lang", "sq");
  await swipe(page, { x: 200, y: 560 }, { y: -400 });
  await expect(page.getByRole("banner")).toHaveAttribute("data-hidden", "true");
  await expect(page.getByRole("banner")).not.toBeInViewport();
});

test("the ring swiped to the middle of the metals row stands straight", async ({ page }) => {
  await page.goto("/");
  const items = page.locator("section[aria-labelledby=gallery-title] li");
  await centre(items.first());
  const tilt = (i: number) =>
    items
      .nth(i)
      .evaluate((el) => Math.abs(parseFloat((el as HTMLElement).style.getPropertyValue("--rot"))));
  await expect.poll(() => tilt(1)).toBeGreaterThan(5);
  await items.nth(1).evaluate((el) => {
    const row = el.parentElement!;
    row.scrollTo({ left: (el as HTMLElement).offsetLeft, behavior: "instant" });
  });
  await expect.poll(() => tilt(1)).toBeLessThan(3);
});

test("a taller screen (address bar gone) shows no strip under the colour section", async ({
  page,
}) => {
  await page.goto("/");
  const section = page.locator("section[aria-labelledby=shift-title]");
  // Scroll into the middle of it: the section itself must carry the colour, not only the part
  // that sticks, which is as tall as the screen with the bars showing.
  await section.evaluate((el) =>
    scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + 600, behavior: "instant" }),
  );
  await scrollEnd(page);
  // Both read in one go, because the colour follows the scroll position.
  await expect
    .poll(() =>
      section.evaluate((el) => {
        const hex = el.querySelector("[data-testid=shift-hex]")!.textContent!;
        const n = parseInt(hex.slice(1), 16);
        const shown = `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
        return getComputedStyle(el).backgroundColor === shown;
      }),
    )
    .toBe(true);
});

for (const size of [SMALL_PHONE, SMALLEST]) {
  test(`the pinned reading's texts don't overlap at ${size.width} × ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    for (const lang of ["English", "Shqip"]) {
      await page.getByRole("button", { name: new RegExp(lang) }).tap();
      const section = page.locator("section[aria-labelledby=scan-title]");
      const gap = await section.evaluate((el) => {
        const last = [...el.querySelectorAll("ol li")].map(
          (li) => li.lastElementChild!.getBoundingClientRect().bottom,
        );
        const note = el.querySelector("ol + p")!.getBoundingClientRect().top;
        return note - Math.max(...last);
      });
      expect(gap, lang).toBeGreaterThanOrEqual(0);
    }
  });
}

test("no page scrolls sideways on the narrowest phone, in either language", async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem("tm-results", JSON.stringify(s)), SAVED);
  await page.setViewportSize(SMALLEST);
  const paths = ["/", "/analyze", "/quiz", "/guide", "/about", "/faq", "/contact", "/my-results"];
  for (const path of [...paths, `/my-results?id=${ID}`]) {
    await page.goto(path);
    if (path.includes("id=")) await expect(page.getByTestId("metal-stage")).toBeVisible();
    for (const lang of ["English", "Shqip"]) {
      await page.getByRole("button", { name: new RegExp(lang) }).tap();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
          message: `${path} ${lang}`,
        })
        .toBeLessThanOrEqual(SMALLEST.width);
    }
  }
});

test("each quiz question opens at the top, with all its answers on screen", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 740 });
  await analysePhoto(page);
  for (const [i, label] of WARM.slice(0, 3).entries()) {
    await page.getByRole("radio", { name: label, exact: true }).check();
    await page.getByRole("button", { name: "Next" }).tap();
    await expect(page.getByText(`Question ${i + 2} of 4`)).toBeInViewport({ ratio: 1 });
    for (const answer of await page.locator("fieldset label").all())
      await expect(answer).toBeInViewport({ ratio: 1 });
  }
});

test("the white-paper step says how a tap went right above the photo", async ({ page }) => {
  await page.goto("/analyze");
  await page
    .getByLabel("Choose a photo")
    .filter({ visible: true })
    .setInputFiles(photos.withPaper());
  await reachCalibration(page);
  const note = page.getByTestId("calibration-note");
  await expect(note).toHaveText("Tap the sheet of white paper");
  await tapPhoto(page, photos.TAP.face);
  await expect(note).toContainText("That's your face");
  await expect(note).toBeInViewport({ ratio: 1 });
  await tapPhoto(page, photos.TAP.paper);
  await expect(note).toHaveText("The colours are corrected. Compare them below.");
  await expect(note).toBeInViewport({ ratio: 1 });
});

test("the menu unrolls and rolls up smoothly, and at once with reduced motion", async ({
  page,
}) => {
  await page.goto("/faq");
  const button = page.getByRole("button", { name: "Menu" });
  const panel = page.locator("header [id]:has(> nav)");
  /** Tap the menu button and list the panel's clip on each frame until `ms` have passed. */
  const clips = (ms: number) =>
    button.evaluate(async (el, wait) => {
      const target = document.getElementById(el.getAttribute("aria-controls")!)!;
      (el as HTMLElement).click();
      const seen = new Set<string>();
      const end = performance.now() + wait;
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        const style = getComputedStyle(target);
        if (style.display !== "none") seen.add(style.clipPath);
      }
      return seen.size;
    }, ms);
  expect(await clips(700)).toBeGreaterThan(5);
  await expect(panel).toBeVisible();
  expect(await clips(700)).toBeGreaterThan(5);
  await expect(panel).toBeHidden();

  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await clips(300)).toBeLessThanOrEqual(2);
  await expect(panel).toBeVisible();
});
