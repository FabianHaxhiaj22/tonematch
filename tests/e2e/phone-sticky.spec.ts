/**
 * Pinned (`sticky`) sections on phones: the result page's "On your skin" panel must not cover the
 * metals list, and no pinned section may hide its own text on a phone held sideways. Uses a saved
 * result with made-up numbers, so no photo is needed.
 */
import { expect, test, type Page } from "@playwright/test";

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
const OPENED = `/my-results?id=${ID}`;
const PHONE = { width: 390, height: 844 };
const SIDEWAYS = { width: 844, height: 390 };
const DESKTOP = { width: 1440, height: 900 };
const HEADER_PX = 72;

test.beforeEach(async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem("tm-results", JSON.stringify(s)), SAVED);
});

const stagePosition = (page: Page) =>
  page.getByTestId("metal-stage").evaluate((el) => getComputedStyle(el).position);

test("the skin panel sticks only in the two-column layout; phones get a ring per row", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(OPENED);
  await expect(page.getByTestId("metal-stage")).toBeVisible();
  expect(await stagePosition(page)).toBe("sticky");
  await expect(page.getByTestId("row-ring").filter({ visible: true })).toHaveCount(0);

  for (const size of [PHONE, SIDEWAYS]) {
    await page.setViewportSize(size);
    expect(await stagePosition(page)).toBe("relative");
    await expect(page.getByTestId("row-ring").filter({ visible: true })).toHaveCount(7);
  }
});

/** How far the worst text in each pinned box sticks out of the part of the screen it has. */
const hiddenText = (page: Page) =>
  page.evaluate(async (header) => {
    const worst: string[] = [];
    const pinned = [...document.querySelectorAll<HTMLElement>("main div")].filter(
      (el) => getComputedStyle(el).position === "sticky" && el.getClientRects().length,
    );
    for (const box of pinned) {
      const track = box.parentElement!;
      const top = track.getBoundingClientRect().top + scrollY;
      const middle = top + Math.max(0, track.offsetHeight - innerHeight) / 2;
      scrollTo({ top: middle, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 1000));
      for (const el of box.querySelectorAll<HTMLElement>("p, h2, h3, a")) {
        const r = el.getBoundingClientRect();
        if (!r.width || el.closest(".sr-only, [aria-hidden='true']:is(li)")) continue;
        const out = Math.max(header - r.top, r.bottom - innerHeight);
        if (out > 1) worst.push(`${el.textContent!.slice(0, 40)}: ${Math.round(out)}px`);
      }
    }
    return { pinned: pinned.length, worst };
  }, HEADER_PX);

for (const path of ["/", "/guide", "/about", OPENED]) {
  test(`sideways, pinned sections keep their text on screen: ${path}`, async ({ page }) => {
    await page.setViewportSize(SIDEWAYS);
    await page.goto(path);
    for (const lang of ["English", "Shqip"]) {
      await page.getByRole("button", { name: new RegExp(lang) }).click();
      const result = await hiddenText(page);
      expect(result.pinned, lang).toBeGreaterThan(0);
      expect(result.worst, lang).toEqual([]);
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    }
  });
}
