import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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
  test("has no axe violations in light mode, dark mode and Albanian", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Find the metals that love your skin",
    );
    await axe(page);

    await page.emulateMedia({ colorScheme: "dark" });
    await axe(page);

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
    await page.getByText("Tips for a good photo").click();
    expect(await noHorizontalScroll(page)).toBe(true);
  });

  test("skip link, header links and the guide link work", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
    await page.getByRole("region", { name: "How it works" }).getByRole("link").click();
    await expect(page).toHaveURL("/guide");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL("/faq");
  });

  test("explains HEIC instead of accepting it", async ({ page }) => {
    await page.goto("/");
    await picker(page).setInputFiles({
      name: "IMG_0001.HEIC",
      mimeType: "image/heic",
      buffer: HEIC_HEAD,
    });
    await expect(photoError(page)).toContainText("HEIC photo");
    await expect(page).toHaveURL("/");
  });
});

test.describe("landing demos (M7.5)", () => {
  const count = (page: Page) => page.getByTestId("mesh-count");
  /** The counter is drawn by CSS (counter() of the registered --tm-count): read that value. */
  const counterValue = (page: Page) =>
    count(page).evaluate((el) => getComputedStyle(el).getPropertyValue("--tm-count").trim());
  const tableCaption = (page: Page) => page.getByTestId("table-caption");

  test("the hero scan: the counter runs to 478 and the caption is in words, in both languages", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("478 points map your face")).toBeVisible();
    await expect.poll(() => counterValue(page), { timeout: 8000 }).toBe("478");
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(page.getByText("478 pika hartëzojnë fytyrën tënde")).toBeVisible();
    await expect(page.getByTestId("mesh-scan")).toContainText("pika");
  });

  test("the light table's sliders work with the keyboard and reorder the ranking", async ({
    page,
  }) => {
    await page.goto("/");
    const table = page.getByRole("region", { name: "See the rules at work" });
    const tone = table.getByRole("slider", { name: /Undertone/ });
    const ranking = table.getByRole("list", { name: "All seven metals, ranked for this colour" });
    await expect(tableCaption(page)).toHaveText(
      "Warm undertone · Tan depth → yellow gold & rose gold suit you best",
    );
    await expect(ranking.getByRole("listitem").first()).toHaveText(/Yellow gold/);
    await tone.focus();
    await page.keyboard.press("Home");
    await expect(tone).toHaveAttribute("aria-valuetext", "Cool undertone");
    await expect(ranking.getByRole("listitem").first()).toHaveText(/Silver/);
    await expect(tableCaption(page)).toHaveText(/^Cool undertone/);
    const depth = table.getByRole("slider", { name: /Depth/ });
    await depth.focus();
    await page.keyboard.press("End");
    await expect(depth).toHaveAttribute("aria-valuetext", "Very deep depth");
    await expect(tableCaption(page)).toHaveText(
      "Cool undertone · Very deep depth → silver, white gold & platinum suit you best",
    );

    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(tableCaption(page)).toHaveText(
      "Nënton i ftohtë · Thellësi shumë e zeshkët → argjend, ar i bardhë dhe platin të rrinë më mirë",
    );
  });

  test("first paint: the hero and the scan are complete without JavaScript", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("478 points map your face")).toBeVisible();
    // The CSS animation still plays without JavaScript and ends at the total.
    await expect.poll(() => counterValue(page), { timeout: 8000 }).toBe("478");
    await expect(tableCaption(page)).toHaveText(/yellow gold & rose gold suit you best/);
    const hidden = await page.evaluate(
      () =>
        [...document.querySelectorAll("main *")].filter((el) => {
          const r = el.getBoundingClientRect();
          const inView = r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
          return inView && el.textContent?.trim() && getComputedStyle(el).opacity === "0";
        }).length,
    );
    expect(hidden).toBe(0);
    await context.close();
  });

  test("nothing above the fold starts hidden once scripts run", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const hidden = await page.evaluate(
      () =>
        [...document.querySelectorAll("main *")].filter((el) => {
          const r = el.getBoundingClientRect();
          const inView = r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
          return inView && el.textContent?.trim() && getComputedStyle(el).opacity === "0";
        }).length,
    );
    expect(hidden).toBe(0);
  });

  test("reduced motion: the scan is drawn finished at once and nothing animates", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    expect(await counterValue(page)).toBe("478");
    // No scan line, no running reveal.
    const line = page.getByTestId("mesh-scan").locator(".tm-scan-line");
    expect(await line.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
    await page.getByRole("slider", { name: /Undertone/ }).fill("-80");
    await expect(tableCaption(page)).toHaveText(/^Cool undertone/);
    // The global reduced-motion rule leaves 0.01 ms transitions (instant); count real motion only.
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && Number(a.effect?.getTiming().duration) > 1)
          .length,
    );
    expect(running).toBe(0);
  });

  test("on a phone the scan waits until it scrolls into view", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(3500); // longer than the whole scan
    // Off screen, it was rewound and paused: the counter hasn't run.
    expect(await counterValue(page)).toBe("0");
    await count(page).scrollIntoViewIfNeeded();
    await expect.poll(() => counterValue(page), { timeout: 8000 }).toBe("478");
  });

  test("the demos never load the analysis model", async ({ page }) => {
    const modelRequests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.startsWith("/models/")) modelRequests.push(r.url());
    });
    await page.goto("/");
    await page.getByRole("slider", { name: /Undertone/ }).fill("-60");
    await page.waitForLoadState("networkidle");
    expect(modelRequests).toEqual([]);
  });
});
