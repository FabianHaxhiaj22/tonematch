/**
 * Content pages and navigation (M6d): /about, /guide, /faq, /contact; header links, the phone
 * menu, the footer, page titles in both languages, motion and accessibility.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { showHeader } from "./support/header";

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const PAGES = [
  {
    path: "/about",
    link: "About",
    h1: "Our story",
    sqH1: "Historia jonë",
    title: "About · ToneMatch",
  },
  {
    path: "/guide",
    link: "Guide",
    h1: "Metals & undertones",
    sqH1: "Metalet dhe nëntonet",
    title: "Metals & undertones · ToneMatch",
  },
  {
    path: "/faq",
    link: "FAQ",
    h1: "Questions, answered",
    sqH1: "Pyetjet e shpeshta",
    title: "FAQ · ToneMatch",
  },
  {
    path: "/contact",
    link: "Contact",
    h1: "Get in touch",
    sqH1: "Na shkruaj",
    title: "Contact · ToneMatch",
  },
] as const;

const axe = async (page: Page) =>
  expect((await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze()).violations).toEqual([]);

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

const toAlbanian = async (page: Page) => {
  await showHeader(page);
  await page.getByRole("button", { name: /Shqip/ }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "sq");
};

/**
 * Open every FAQ answer, so axe and the width checks also cover the answers. The page itself
 * keeps only one open (D-054), and would be fading the others shut while axe reads them, so the
 * `toggle` events that tell it are stopped here.
 */
const openAllDetails = async (page: Page) => {
  await page.evaluate(() => {
    document.addEventListener("toggle", (e) => e.stopImmediatePropagation(), true);
    document.querySelectorAll("details").forEach((d) => (d.open = true));
  });
  await expect(page.locator("details:not([open])")).toHaveCount(0);
};

for (const p of PAGES) {
  test.describe(p.path, () => {
    test("has no axe violations in English and Albanian", async ({ page }) => {
      // No section fading in while axe reads it (the fade is tested under "motion" below).
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(p.path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.h1);
      await expect(page).toHaveTitle(p.title);
      await openAllDetails(page);
      await axe(page);

      await toAlbanian(page);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.sqH1);
      await axe(page);
    });

    test("fits a 360 px screen without horizontal scrolling, in both languages", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(p.path);
      await openAllDetails(page);
      expect(await noHorizontalScroll(page)).toBe(true);
      await toAlbanian(page);
      expect(await noHorizontalScroll(page)).toBe(true);
      await page.getByRole("button", { name: "Menyja" }).click();
      expect(await noHorizontalScroll(page)).toBe(true);
    });

    test("only talks to its own origin", async ({ page, baseURL }) => {
      const origins = new Set<string>();
      page.on("request", (r) => origins.add(new URL(r.url()).origin));
      await page.goto(p.path);
      await page.waitForLoadState("networkidle");
      expect([...origins]).toEqual([new URL(baseURL!).origin]);
    });
  });
}

test.describe("page titles and descriptions", () => {
  test("follow the language, also after navigating", async ({ page }) => {
    await page.goto("/faq");
    const description = page.locator('meta[name="description"]');
    await expect(description).toHaveAttribute("content", /^Answers about privacy/);
    await toAlbanian(page);
    await expect(page).toHaveTitle("Pyetje të shpeshta · ToneMatch");
    await expect(description).toHaveAttribute("content", /^Përgjigje për privatësinë/);

    await page
      .getByRole("navigation", { name: "Navigimi kryesor" })
      .getByRole("link", { name: "Udhëzuesi" })
      .click();
    await expect(page).toHaveURL("/guide");
    await expect(page).toHaveTitle("Metalet dhe nëntonet · ToneMatch");
  });

  test("server HTML has the English title and description", async ({ request }) => {
    const html = await (await request.get("/contact")).text();
    expect(html).toContain("<title>Contact · ToneMatch</title>");
    expect(html).toContain('content="How to get in touch with the ToneMatch team."');
  });
});

test.describe("header and footer", () => {
  test("desktop: page links with the current page marked, no menu button", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/guide");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link")).toHaveText(["Analyse", "Guide", "FAQ", "About"]);
    await expect(nav.getByRole("link", { name: "Guide" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
  });

  test("footer links reach every page", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("navigation", { name: "Site" });
    await expect(footer.getByRole("link")).toHaveText([
      "About",
      "Guide",
      "FAQ",
      "Contact",
      "My results",
    ]);
    for (const p of PAGES) {
      await footer.getByRole("link", { name: p.link, exact: true }).click();
      await expect(page).toHaveURL(p.path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.h1);
    }
  });
});

test.describe("phone menu", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("keyboard: Enter opens, Tab reaches the links, Escape closes and returns focus", async ({
    page,
  }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: "Menu" });
    await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const menu = page.getByRole("navigation", { name: "Main" });
    await expect(menu).toBeVisible();

    for (const name of ["Analyse", "Guide", "FAQ", "About"]) {
      await page.keyboard.press("Tab");
      await expect(menu.getByRole("link", { name })).toBeFocused();
    }

    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
    await expect(menu).toBeHidden();
  });

  test("choosing a link navigates and closes the menu; a tap outside closes it", async ({
    page,
  }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: "Menu" });
    await button.click();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL("/faq");
    await expect(button).toHaveAttribute("aria-expanded", "false");

    await button.click();
    await expect(
      page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "FAQ" }),
    ).toHaveAttribute("aria-current", "page");
    // Below the open panel (it covers the top of the page).
    await page.mouse.click(180, 640);
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("the open menu has no axe violations", async ({ page }) => {
    await page.goto("/about");
    await page.getByRole("button", { name: "Menu" }).click();
    // Check the open menu, not a frame of its links fading in.
    for (const row of await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("listitem")
      .all())
      await expect(row).toHaveCSS("opacity", "1");
    await axe(page);
  });

  test("the header fits at 360 px in both languages", async ({ page }) => {
    await page.goto("/");
    for (const lang of ["en", "sq"]) {
      if (lang === "sq") await toAlbanian(page);
      const box = await page
        .getByRole("banner")
        .getByRole("button", { name: /^(Menu|Menyja)$/ })
        .boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(360 - 16 + 0.5);
      expect(await noHorizontalScroll(page)).toBe(true);
    }
  });
});

test.describe("FAQ disclosures", () => {
  test("open and close with the mouse and the keyboard", async ({ page }) => {
    await page.goto("/faq");
    const item = page.locator("#faq-heic");
    const summary = item.locator("summary");
    const answer = item.getByText(/photos are HEIC/);
    await expect(answer).toBeHidden();

    await summary.click();
    await expect(item).toHaveAttribute("open", "");
    await expect(answer).toBeVisible();
    await summary.click();
    await expect(answer).toBeHidden();

    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(answer).toBeVisible();
    await page.keyboard.press("Space");
    await expect(answer).toBeHidden();
  });
});

test.describe("FAQ, one question at a time", () => {
  for (const motion of ["no-preference", "reduce"] as const) {
    test(`closes the other without moving the clicked question (${motion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: motion });
      await page.setViewportSize({ width: 390, height: 700 });
      await page.goto("/faq");
      await page.waitForLoadState("networkidle");
      await page.locator("#faq-photo summary").click();
      const next = page.locator("#faq-saved summary");
      await next.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.waitForTimeout(1500); // smooth scroll settles
      const before = (await next.boundingBox())!.y;
      await next.click();
      await expect(page.locator("#faq-photo")).not.toHaveAttribute("open", "");
      await expect(page.locator("#faq-saved")).toHaveAttribute("open", "");
      await page.waitForTimeout(800);
      expect(Math.abs((await next.boundingBox())!.y - before)).toBeLessThanOrEqual(2);
    });
  }
});

test.describe("short pages", () => {
  test("the footer ends at the bottom of the window", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 1800 });
    for (const path of ["/contact", "/results", "/my-results"]) {
      await page.goto(path);
      const footer = (await page.getByRole("contentinfo").boundingBox())!;
      expect(Math.round(footer.y + footer.height), path).toBe(1800);
    }
  });
});

test.describe("motion", () => {
  test("sections on screen never start hidden; sections below fade in when scrolled to", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/guide");
    const first = page.locator("[data-reveal]").first();
    const last = page.locator("[data-reveal]").last();
    await expect(first).toHaveAttribute("data-reveal", "done");
    await expect(last).toHaveAttribute("data-reveal", "waiting");
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveAttribute("data-reveal", "revealing");
    await expect(last).toHaveCSS("opacity", "1");
  });

  test("with reduced motion nothing is ever hidden", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/guide");
    await page.waitForLoadState("networkidle");
    const states = await page
      .locator("[data-reveal]")
      .evaluateAll((els) =>
        els.map((e) => [e.getAttribute("data-reveal"), getComputedStyle(e).opacity]),
      );
    expect(states.length).toBeGreaterThan(5);
    for (const [state, opacity] of states) {
      expect(state).toBe("shown");
      expect(opacity).toBe("1");
    }
  });

  test("the server HTML is fully visible (no section starts at opacity 0)", async ({ request }) => {
    const html = await (await request.get("/guide")).text();
    expect(html).toContain("data-reveal");
    expect(html).not.toMatch(/data-reveal="[^"]*"[^>]*opacity:\s*0/);
    expect(html).not.toMatch(/opacity:\s*0[^>]*data-reveal/);
  });
});
