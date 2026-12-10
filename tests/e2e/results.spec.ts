/**
 * The results page (M6b-2) and the full flow against the production build, with the real
 * MediaPipe worker and model on the public-domain NASA portrait (support/photos.ts).
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { SPLIT, WARM, analysePhoto, answerQuiz, h1, reachResults } from "./support/flow";

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

/** Pick a theme in the header's panel (D-037), as theme.spec.ts does; `group` is its label. */
async function chooseTheme(page: Page, name: string, group = "Theme") {
  await page.getByRole("button", { name: new RegExp(`^${group}:`) }).click();
  await page.getByRole("group", { name: group }).getByText(name, { exact: true }).click();
  await expect(page.getByRole("radio", { name })).toBeChecked();
  await page.keyboard.press("Escape");
}

test.beforeEach(async ({ page }) => {
  // Settled screens for axe; the motion test below turns this off.
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test.describe("full flow: upload → analysis → quiz → results", () => {
  test("shows every section of the results, from numbers kept in this tab only", async ({
    page,
    baseURL,
  }) => {
    const foreign: string[] = [];
    page.on("request", (r) => {
      const url = r.url();
      if (!url.startsWith(`${baseURL}/`) && !/^(data|blob):/.test(url)) foreign.push(url);
    });

    await analysePhoto(page);
    // The photo was released after analysis (M6b-1): no blob: preview is left on the page.
    await expect(page.locator('img[src^="blob:"]')).toHaveCount(0);
    await answerQuiz(page, WARM);

    const modelRequests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.startsWith("/models/")) modelRequests.push(r.url());
    });
    await page.getByRole("link", { name: "See my results" }).click();
    await expect(page).toHaveURL("/results");

    // Profile
    const heading = page.getByTestId("profile-heading").filter({ visible: true });
    await expect(heading.locator("> span").first()).toHaveText(
      /^(Cool|Neutral|Warm) undertone(, leaning (cool|warm))?$/,
    );
    await expect(page.getByTestId("best-line").filter({ visible: true })).toHaveText(
      /suit(s)? you best$|both suit you/,
    );
    // The three summary boxes (M7.5).
    for (const name of ["Undertone", "Confidence", "Depth"]) {
      await expect(page.getByRole("region", { name, exact: true })).toBeVisible();
    }
    const dialScore = Number(await page.getByTestId("undertone-dial").getAttribute("data-score"));
    expect(dialScore).toBeGreaterThanOrEqual(-1);
    expect(dialScore).toBeLessThanOrEqual(1);
    await expect(page.getByText(/^Up to 85% without white-paper calibration.$/)).toBeVisible();
    await expect(page.locator("[data-mst-track] > span")).toHaveCount(10);
    await expect(page.locator("[data-mst-track] > [data-current]")).toHaveCount(1);
    await expect(page.getByText("Your skin, as sampled")).toBeVisible();
    await expect(page.getByText("Colours on screen are approximate.")).toBeVisible();
    await expect(
      page.getByText(/^About \d+ on the Monk Skin Tone scale \(approximate\)$/),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
    const percent = await page.locator("[data-percent]").getAttribute("data-percent");
    await expect(page.getByText(`${percent}%`, { exact: true })).toBeVisible();

    // Summary, metals as spheres on the skin colour, styles in four cards, gemstones
    const metals = page.getByRole("region", { name: "Metals for you" });
    await expect(metals.getByRole("heading", { name: "Best for you" })).toBeVisible();
    expect(await metals.locator("[data-metal]").count()).toBe(7);
    expect(await metals.locator("[data-sphere]").count()).toBe(7);
    expect(await metals.locator("[data-skin-disc]").count()).toBe(7);
    const cards = page.getByRole("region", { name: "Styles to try" }).locator("[data-category]");
    await expect(cards).toHaveCount(4);
    await expect(
      page.getByRole("region", { name: "Gemstones" }).getByRole("listitem").first(),
    ).toBeVisible();
    // The disclaimer is said once, in the footer (D-039).
    await expect(page.getByRole("contentinfo")).toContainText(
      "Style guidance based on colour analysis, not a measurement. Lighting and cameras affect results.",
    );
    await expect(page.getByRole("main").getByText(/Lighting and cameras/)).toHaveCount(0);

    // Nothing left the device, and /results itself loaded no model files.
    await page.waitForLoadState("networkidle");
    expect(foreign).toEqual([]);
    expect(modelRequests).toEqual([]);

    // The step indicator leads back to the questions with the answers kept.
    await page
      .getByRole("navigation", { name: "Steps" })
      .getByRole("link", { name: "2. Refine" })
      .click();
    await expect(page).toHaveURL("/quiz");
    await expect(page.getByText("Golden or peachy")).toBeVisible();
    await page.getByRole("link", { name: "See my results" }).click();
    await expect(page.getByRole("heading", { name: "Metals for you" })).toBeVisible();

    // Start again clears everything and returns to the photo step.
    await page.getByRole("button", { name: "Start again" }).click();
    await expect(page).toHaveURL("/analyze");
    await expect(h1(page)).toHaveText("Choose a photo");
  });

  test("a split quiz shows 'Both can work' clearly, not as fine print", async ({ page }) => {
    await reachResults(page, SPLIT);
    await expect(h1(page)).toHaveText("Both can work");
    await expect(page.getByText(/^Undertone reading: /)).toBeVisible();
    const lead = page.getByTestId("lead-note");
    await expect(lead).toContainText("Both metal families can work for you.");
    // Body text at 18 px, above the metals, not small print at the bottom.
    const size = await lead.locator("p").evaluate((p) => parseFloat(getComputedStyle(p).fontSize));
    expect(size).toBeGreaterThanOrEqual(18);
    const leadTop = (await lead.boundingBox())!.y;
    const metalsTop = (await page.getByRole("heading", { name: "Metals for you" }).boundingBox())!
      .y;
    expect(leadTop).toBeLessThan(metalsTop);
    // Said once: no summary line repeating it, and each metal has its own reason.
    await expect(page.getByText(/We couldn't tell clearly enough/)).toHaveCount(0);
    const reasons = await page.locator("[data-metal] p + p").allTextContents();
    expect(reasons).toHaveLength(7);
    expect(new Set(reasons).size).toBe(reasons.length);
    await axe(page);
  });

  test("refine: 'Reading now' follows the answers and matches the results page", async ({
    page,
  }) => {
    await analysePhoto(page);
    const reading = page.getByTestId("reading-now").filter({ visible: true });
    const pearls = page.getByTestId("pearl-chain").filter({ visible: true });
    // Before any answer: the photo's own reading.
    await expect(reading).toContainText(/^Reading now.+Confidence \d+%$/);
    await expect(pearls.locator("[data-done]")).toHaveCount(0);
    const before = await reading.textContent();

    for (const [i, label] of WARM.entries()) {
      await page.getByRole("radio", { name: label, exact: true }).check();
      // Choosing marks the card but never moves on by itself (WCAG 2.2 3.2.2).
      await expect(
        page.getByRole("group", { name: new RegExp(`Question ${i + 1} of 4`) }),
      ).toBeVisible();
      await expect(pearls.locator("[data-done]")).toHaveCount(i + 1);
      await page.getByRole("button", { name: i === 3 ? "See my answers" : "Next" }).click();
    }
    await expect(page.getByRole("heading", { name: "Your answers" })).toBeFocused();
    // Four agreeing answers change the reading (they add confidence).
    await expect(reading).not.toHaveText(before!);
    const [, label, percent] = (await reading.textContent())!.match(
      /^Reading now(.+?)Confidence (\d+)%$/,
    )!;

    await page.getByRole("link", { name: "See my results" }).click();
    await expect(page.locator("[data-percent]")).toHaveAttribute("data-percent", percent!);
    await expect(page.getByTestId("profile-heading").filter({ visible: true })).toContainText(
      label!.trim(),
    );
  });
});

test.describe("layout", () => {
  /**
   * The depth's separator dot sits outside the depth's left edge. Beside the undertone it shows
   * in the gap; when the depth wraps to its own line, it starts at the heading's left edge and
   * the dot falls outside the heading, where overflow-x: clip hides it.
   */
  async function headingLayout(page: Page) {
    return page
      .getByTestId("profile-heading")
      .filter({ visible: true })
      .evaluate((h) => {
        const [undertone, depth] = [...h.children] as HTMLElement[];
        const dot = depth!.querySelector('[aria-hidden="true"]')!.getBoundingClientRect();
        const box = h.getBoundingClientRect();
        const u = undertone!.getBoundingClientRect();
        const d = depth!.getBoundingClientRect();
        return {
          wrapped: d.top >= u.bottom - 4,
          depthAtLineStart: Math.abs(d.left - box.left) < 1,
          dotOutside: dot.right <= box.left + 0.5,
          dotBetween: dot.left >= u.right && dot.right <= d.left,
          clipped: getComputedStyle(h).overflowX === "clip",
        };
      });
  }

  test("a wrapped depth goes to its own line without a leading dot (EN/SQ, desktop/phone)", async ({
    page,
  }) => {
    await reachResults(page);
    const seen = new Set<boolean>();
    for (const width of [1440, 1024, 768, 390, 360]) {
      await page.setViewportSize({ width, height: 900 });
      for (const lang of ["English", "Shqip"]) {
        await page.getByRole("button", { name: new RegExp(lang) }).click();
        const l = await headingLayout(page);
        expect(l.clipped).toBe(true);
        if (l.wrapped) {
          expect(l.depthAtLineStart, `${width} ${lang}`).toBe(true);
          expect(l.dotOutside, `${width} ${lang}`).toBe(true);
        } else {
          expect(l.dotBetween, `${width} ${lang}`).toBe(true);
        }
        seen.add(l.wrapped);
      }
    }
    expect([...seen].sort()).toEqual([false, true]); // both layouts were checked
  });

  test("the three summary boxes sit side by side on desktop and stack on phones", async ({
    page,
  }) => {
    await reachResults(page);
    const tops = () =>
      Promise.all(
        ["box-undertone", "box-confidence", "box-depth"].map(async (id) =>
          Math.round((await page.getByTestId(id).filter({ visible: true }).boundingBox())!.y),
        ),
      );
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(async () => new Set(await tops()).size).toBe(1);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(async () => new Set(await tops()).size).toBe(3);
  });
});

test.describe("accessibility", () => {
  test("no axe violations in light, dark and Albanian", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
    await reachResults(page);
    await chooseTheme(page, "Light"); // forced light while the system prefers dark
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await axe(page);

    await chooseTheme(page, "Dark");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await axe(page);

    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "sq");
    await expect(page.getByRole("heading", { name: "Metalet për ty" })).toBeVisible();
    await axe(page);

    await chooseTheme(page, "E çelët", "Tema");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await axe(page);
  });

  test("the quiz, restyled, has no axe violations at the summary with results available", async ({
    page,
  }) => {
    await analysePhoto(page);
    await answerQuiz(page, WARM);
    await expect(page.getByRole("link", { name: "See my results" })).toBeVisible();
    await axe(page);
  });

  test("a refine question with its reading has no axe violations in light, dark and Albanian", async ({
    page,
  }) => {
    await analysePhoto(page);
    await page.getByRole("radio", { name: WARM[0], exact: true }).check();
    await axe(page);
    await chooseTheme(page, "Dark");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await axe(page);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(h1(page)).toHaveText("Saktëso rezultatin");
    await axe(page);
  });
});

test.describe("phone width", () => {
  test("results and the quiz fit 360 px without horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await reachResults(page);
    expect(await noHorizontalScroll(page)).toBe(true);
    await page.getByRole("button", { name: /Shqip/ }).click();
    await expect(page.getByRole("heading", { name: "Metalet për ty" })).toBeVisible();
    expect(await noHorizontalScroll(page)).toBe(true);

    await page.goto("/quiz"); // fresh page: question 1
    expect(await noHorizontalScroll(page)).toBe(true);
  });
});

test.describe("without an analysis", () => {
  test("/results asks to start with a photo and never loads the model", async ({ page }) => {
    const modelRequests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.startsWith("/models/")) modelRequests.push(r.url());
    });
    await page.goto("/results");
    await expect(h1(page)).toHaveText("No results yet");
    await axe(page);
    await page.getByRole("link", { name: "Start with a photo" }).click();
    await expect(page).toHaveURL("/analyze");
    await expect(h1(page)).toHaveText("Choose a photo");
    await page.waitForLoadState("networkidle");
    expect(modelRequests).toEqual([]);
  });

  test("the quiz summary asks for a photo instead of 'See my results'", async ({ page }) => {
    await page.goto("/quiz");
    for (const [i, label] of WARM.entries()) {
      await page.getByRole("radio", { name: label, exact: true }).check();
      await page.getByRole("button", { name: i === 3 ? "See my answers" : "Next" }).click();
    }
    await expect(page.getByRole("link", { name: "See my results" })).toHaveCount(0);
    await expect(
      page.getByText("Your results also need a photo. Your answers are kept."),
    ).toBeVisible();
    await page.getByRole("link", { name: "Start with a photo" }).click();
    await expect(page).toHaveURL("/analyze");
  });

  test("a reload on /results forgets the result (memory only)", async ({ page }) => {
    await reachResults(page);
    await page.reload();
    await expect(h1(page)).toHaveText("No results yet");
  });
});

test.describe("motion", () => {
  /**
   * Record the confidence ring's first stroke-dashoffset as soon as it renders (before any
   * animation frame). The ring is empty at the circumference and full at 0.
   */
  async function watchRing(page: Page) {
    await page.evaluate(() => {
      const w = window as unknown as { __ring?: number[] };
      w.__ring = [];
      new MutationObserver(() => {
        const ring = document.querySelector<SVGCircleElement>('[data-testid="confidence-ring"]');
        if (ring && w.__ring!.length === 0) {
          w.__ring!.push(parseFloat(getComputedStyle(ring).strokeDashoffset));
        }
      }).observe(document.body, { childList: true, subtree: true });
    });
  }
  const ringState = (page: Page) =>
    page.evaluate(() => {
      const ring = document.querySelector<SVGCircleElement>('[data-testid="confidence-ring"]')!;
      const circumference = 2 * Math.PI * ring.r.baseVal.value;
      const percent = Number(ring.dataset.percent);
      return {
        first: (window as unknown as { __ring: number[] }).__ring[0]!,
        now: parseFloat(getComputedStyle(ring).strokeDashoffset),
        empty: circumference,
        full: circumference * (1 - percent / 100),
      };
    });

  test("the boxes reveal and the confidence ring fills from empty", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await analysePhoto(page);
    await answerQuiz(page, WARM);
    await watchRing(page);
    await page.getByRole("link", { name: "See my results" }).click();
    await expect(page.getByRole("heading", { name: "Metals for you" })).toBeVisible();
    const r = await ringState(page);
    expect(r.first).toBeCloseTo(r.empty, 0);
    await expect.poll(async () => Math.round((await ringState(page)).now)).toBe(Math.round(r.full));
  });

  test("with reduced motion the ring is drawn at its value straight away", async ({ page }) => {
    await analysePhoto(page);
    await answerQuiz(page, WARM);
    await watchRing(page);
    await page.getByRole("link", { name: "See my results" }).click();
    await expect(page.getByRole("heading", { name: "Metals for you" })).toBeVisible();
    const r = await ringState(page);
    expect(r.first).toBeCloseTo(r.full, 0);
  });
});
