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
  const caption = (page: Page) => page.getByTestId("case-caption");
  const toneChip = (page: Page, n: number) =>
    page
      .getByRole("group", { name: "Choose a skin tone to see the case change" })
      .getByRole("radio")
      .nth(n);

  test("the case's tone picker works with the keyboard, in English and Albanian", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(caption(page)).toHaveText(
      "Warm undertone · Tan depth → yellow gold & rose gold suit you best",
    );
    const chips = page.getByRole("group", { name: "Choose a skin tone to see the case change" });
    await chips.getByRole("radio").nth(3).focus();
    await page.keyboard.press("ArrowRight");
    await expect(chips.getByRole("radio").nth(4)).toBeChecked();
    await expect(caption(page)).toHaveText(/^Neutral undertone · Deep depth → gold and silver/);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(caption(page)).toHaveText(
      "Cool undertone · Very deep depth → silver, white gold & platinum suit you best",
    );
    await expect(page.getByTestId("vitrine-case").getByRole("listitem").first()).toHaveText(
      /Silver/,
    );

    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(caption(page)).toHaveText(
      "Nënton i ftohtë · Thellësi shumë e zeshkët → argjend, ar i bardhë dhe platin të rrinë më mirë",
    );
  });

  test("the light table's sliders work with the keyboard and reorder the ranking", async ({
    page,
  }) => {
    await page.goto("/");
    const table = page.getByRole("region", { name: "See the rules at work" });
    const tone = table.getByRole("slider", { name: /Undertone/ });
    const ranking = table.getByRole("list", { name: "All seven metals, ranked for this colour" });
    await expect(ranking.getByRole("listitem").first()).toHaveText(/Yellow gold/);
    await tone.focus();
    await page.keyboard.press("Home");
    await expect(tone).toHaveAttribute("aria-valuetext", "Cool undertone");
    await expect(ranking.getByRole("listitem").first()).toHaveText(/Silver/);
    await expect(table.getByTestId("table-caption")).toHaveText(/^Cool undertone/);
    const depth = table.getByRole("slider", { name: /Depth/ });
    await depth.focus();
    await page.keyboard.press("End");
    await expect(depth).toHaveAttribute("aria-valuetext", "Very deep depth");
  });

  test("first paint: the hero and the case are complete without JavaScript", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(caption(page)).toHaveText(/yellow gold & rose gold suit you best/);
    await expect(page.getByTestId("vitrine-case").getByRole("listitem")).toHaveCount(3);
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

  test("reduced motion: picking a tone re-plates with no animation", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await toneChip(page, 0).check();
    await expect(caption(page)).toHaveText(/^Cool undertone/);
    await expect(page.getByTestId("replate")).toHaveCount(0);
    const running = await page.evaluate(
      // The global reduced-motion rule leaves 0.01 ms transitions (instant); count real motion only.
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && Number(a.effect?.getTiming().duration) > 1)
          .length,
    );
    expect(running).toBe(0);
  });

  test("the demos never load the analysis model", async ({ page }) => {
    const modelRequests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.startsWith("/models/")) modelRequests.push(r.url());
    });
    await page.goto("/");
    await toneChip(page, 0).check();
    await page.getByRole("slider", { name: /Undertone/ }).fill("-60");
    await page.waitForLoadState("networkidle");
    expect(modelRequests).toEqual([]);
  });
});
