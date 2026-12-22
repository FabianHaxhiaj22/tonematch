import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { showHeader } from "./support/header";

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const HEIC_HEAD = Buffer.concat([
  Buffer.from([0, 0, 0, 0x18]),
  Buffer.from("ftypheic"),
  Buffer.alloc(16),
]);

const axe = async (page: Page) =>
  expect((await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze()).violations).toEqual([]);

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

// Next 16 keeps visited routes mounted but hidden (React <Activity>), so a page can contain a
// hidden copy of another page's picker: always target the visible one.
const picker = (page: Page, label = "Choose a photo") =>
  page.getByLabel(label).filter({ visible: true });

// Scoped to <main>: Next's route announcer is also a role="alert" region.
const photoError = (page: Page) => page.getByRole("main").getByRole("alert");

test.describe("landing page", () => {
  test("has no axe violations in English and Albanian", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Find the metals that love your skin",
    );
    await axe(page);

    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "sq");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Gjej metalet që i rrinë bukur lëkurës sate",
    );
    await axe(page);
  });

  test("works at phone width without horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    expect(await noHorizontalScroll(page)).toBe(true);
    await page.goto("/analyze");
    await page.getByText("Tips for a good photo").click();
    expect(await noHorizontalScroll(page)).toBe(true);
  });

  test("skip link, header links and the guide link work", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
    await showHeader(page);
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Guide" })
      .click();
    await expect(page).toHaveURL("/guide");
    await page.getByRole("region", { name: "How it works" }).getByRole("link").click();
    await expect(page).toHaveURL("/guide");
    await showHeader(page);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL("/faq");
  });

  test("explains HEIC instead of accepting it", async ({ page }) => {
    await page.goto("/analyze");
    await picker(page).setInputFiles({
      name: "IMG_0001.HEIC",
      mimeType: "image/heic",
      buffer: HEIC_HEAD,
    });
    await expect(photoError(page)).toContainText("HEIC photo");
    await expect(page).toHaveURL("/analyze");
  });
});

test.describe("landing sections (redesign milestone 3)", () => {
  const hero = (page: Page) => page.locator("section", { has: page.locator("#hero-title") });
  const hex = (page: Page) => page.getByTestId("shift-hex");

  test("the hero shows an example reading and the three samples, in both languages", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(hero(page).getByText("Example reading")).toBeVisible();
    await expect(hero(page).getByText("Yellow gold")).toBeVisible({ timeout: 8000 });
    for (const area of ["Forehead", "Left cheek", "Right cheek"]) {
      await expect(hero(page).getByText(area, { exact: true })).toBeVisible({ timeout: 8000 });
    }
    await expect(page.getByRole("link", { name: "Start your scan" }).first()).toHaveAttribute(
      "href",
      "/analyze",
    );
    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(hero(page).getByText("Shembull leximi")).toBeVisible();
    await expect(hero(page).getByText("Balli", { exact: true })).toBeVisible();
  });

  test("the light table's sliders work with the keyboard (now on the guide)", async ({ page }) => {
    await page.goto("/guide");
    const table = page.getByRole("region", { name: "See the rules at work" });
    const caption = page.getByTestId("table-caption");
    const tone = table.getByRole("slider", { name: /Undertone/ });
    const ranking = table.getByRole("list", { name: "All seven metals, ranked for this colour" });
    await expect(caption).toHaveText(
      "Warm undertone · Tan skin → yellow gold & rose gold suit you best",
    );
    await tone.focus();
    await page.keyboard.press("Home");
    await expect(tone).toHaveAttribute("aria-valuetext", "Cool undertone");
    await expect(ranking.getByRole("listitem").first()).toHaveText(/Silver/);
    const depth = table.getByRole("slider", { name: /Depth/ });
    await depth.focus();
    await page.keyboard.press("End");
    await expect(caption).toHaveText(
      "Cool undertone · Very deep skin → silver, white gold & platinum suit you best",
    );
    await showHeader(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(caption).toHaveText(
      "Nënton i ftohtë · Lëkurë shumë e zeshkët → argjend, ar i bardhë dhe platin të rrinë më mirë",
    );
  });

  test("the colour shift moves through the depth tones as you scroll", async ({ page }) => {
    await page.goto("/");
    const start = await hex(page).innerText();
    expect(start).toBe("#F3D7C2");
    await page.evaluate(() => {
      const el = document.getElementById("shift-title")!.closest("section")!;
      window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top + el.offsetHeight);
    });
    await expect.poll(() => hex(page).innerText()).toBe("#4A2C1C");
  });

  test("the pinned scan changes its reading as you scroll", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Reading 1 of 3")).toBeVisible();
    await page.evaluate(() => {
      const el = document.getElementById("scan-title")!.closest("section")!;
      window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top + el.offsetHeight * 0.9);
    });
    await expect(page.getByText("Reading 3 of 3")).toBeVisible();
  });

  test("desktop: the ring gallery pins and slides sideways; phone: it swipes with scroll-snap", async ({
    page,
  }) => {
    await page.goto("/");
    const row = page.getByRole("list").filter({ has: page.getByText("Mixed metals") });
    const section = page.locator("section", { has: page.locator("#gallery-title") });
    const inner = section.locator("> div");
    expect(await inner.evaluate((e) => getComputedStyle(e).position)).toBe("sticky");
    await page.evaluate(() => {
      const el = document.getElementById("gallery-title")!.closest("section")!;
      window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top + el.offsetHeight * 0.5);
    });
    await expect.poll(() => row.evaluate((e) => getComputedStyle(e).transform)).not.toBe("none");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    expect(await inner.evaluate((e) => getComputedStyle(e).position)).not.toBe("sticky");
    expect(await row.evaluate((e) => getComputedStyle(e).scrollSnapType)).toContain("x");
    expect(await noHorizontalScroll(page)).toBe(true);
  });

  test("the compare slider works with the keyboard", async ({ page }) => {
    await page.goto("/");
    const slider = page.getByRole("slider", { name: "Compare silver and gold on the same skin" });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(slider).toHaveValue("0");
    await page.keyboard.press("End");
    await expect(slider).toHaveValue("100");
  });

  test("first paint: the heading, the readout and the sections are in the page without JavaScript", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(hero(page).getByText("Yellow gold")).toBeAttached();
    await expect(page.getByRole("region", { name: "Every metal, ranked for you." })).toBeAttached();
    // The readout fades in on its own timeline: all of it is there a few seconds later.
    await expect(hero(page).getByText("Yellow gold")).toBeVisible({ timeout: 8000 });
    await context.close();
  });

  test("reduced motion: nothing animates on its own and everything is visible at once", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(hero(page).getByText("Yellow gold")).toBeVisible({ timeout: 1000 });
    await expect(hero(page).getByText("Forehead", { exact: true })).toBeVisible({ timeout: 1000 });
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && Number(a.effect?.getTiming().duration) > 1)
          .length,
    );
    expect(running).toBe(0);
  });

  test("the landing page never loads the analysis model", async ({ page }) => {
    const modelRequests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.startsWith("/models/")) modelRequests.push(r.url());
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(modelRequests).toEqual([]);
  });
});
