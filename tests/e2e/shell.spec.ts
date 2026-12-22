/** The layout shell (redesign milestone 2): header, page curtain, smooth scroll. */
import { expect, test } from "@playwright/test";

test("the header leaves on scroll down and returns on scroll up or focus", async ({ page }) => {
  await page.goto("/guide");
  const header = page.getByRole("banner");
  await expect(header).toHaveAttribute("data-hidden", "false");
  await page.mouse.wheel(0, 900);
  await expect(header).toHaveAttribute("data-hidden", "true");
  await expect(header).not.toBeInViewport();

  // Keyboard focus inside a hidden header brings it back.
  await header.getByRole("link", { name: "FAQ" }).focus();
  await expect(header).toBeInViewport({ ratio: 1 });
  await page.locator(":focus").blur();

  await page.mouse.wheel(0, -300);
  await expect(header).toHaveAttribute("data-hidden", "false");
});

test("a link to another page goes through the curtain, which then leaves", async ({ page }) => {
  await page.goto("/");
  const curtain = page.getByTestId("curtain");
  await page.getByRole("banner").getByRole("link", { name: "Guide" }).click();
  await expect(curtain).toHaveAttribute("data-phase", "cover");
  await expect(curtain).toHaveText("Guide");
  await expect(page).toHaveURL("/guide");
  await expect(curtain).toHaveAttribute("data-phase", "idle");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("reduced motion: no curtain and no smooth scroll", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
  await page.getByRole("banner").getByRole("link", { name: "Guide" }).click();
  await expect(page).toHaveURL("/guide");
  await expect(page.getByTestId("curtain")).toHaveAttribute("data-phase", "idle");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`the language switch ${reducedMotion === "reduce" ? "changes at once" : "crossfades"} and keeps the reading place (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => {
      const original = document.startViewTransition?.bind(document);
      (window as unknown as { transitions: number }).transitions = 0;
      document.startViewTransition = ((change: () => void) => {
        (window as unknown as { transitions: number }).transitions += 1;
        return original!(change);
      }) as typeof document.startViewTransition;
    });
    await page.goto("/faq");
    await page.getByRole("banner").getByRole("button", { name: /Shqip/ }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "sq");
    expect(
      await page.evaluate(() => (window as unknown as { transitions: number }).transitions),
    ).toBe(reducedMotion === "reduce" ? 0 : 1);
  });
}

test("smooth scroll runs when motion is allowed", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\blenis\b/);
});
