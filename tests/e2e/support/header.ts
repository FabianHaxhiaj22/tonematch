/**
 * The header slides away on scroll down (redesign milestone 2), so before clicking something in it
 * a test does what a user does: goes back up.
 */
import { expect, type Page } from "@playwright/test";

export async function showHeader(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole("banner")).toHaveAttribute("data-hidden", "false");
  await expect(page.getByRole("banner")).toBeInViewport({ ratio: 1 });
}
