/**
 * Drive the whole flow in one page session (the analysis and the answers live in memory, so a
 * reload would lose them): photo on the landing page → analysis on /analyze with the real
 * MediaPipe worker → the optional white-paper step (skipped, or used) → the four questions →
 * results.
 */
import { expect, type Locator, type Page } from "@playwright/test";
import * as photos from "./photos";
import { ANALYSIS_DONE_TIMEOUT_MS } from "./timeouts";

/** One answer label per question, in order. */
export type Answers = readonly [string, string, string, string];

/** All warm. */
export const WARM: Answers = ["Green or olive", "Golden or peachy", "Gold", "Off-white or cream"];
/** Two warm, two cool: quiz consistency 0, which always lands below the confidence threshold. */
export const SPLIT: Answers = ["Green or olive", "Pink or rosy", "Gold", "Pure white"];

// Next 16 keeps visited routes mounted but hidden (React <Activity>): always target visible ones.
export const h1 = (page: Page) => page.getByRole("heading", { level: 1 }).filter({ visible: true });

/** Heading of the optional white-paper step that follows a usable analysis (M7). */
export const CALIBRATE_TITLE = "Correct the colours (optional)";

/** The photo on the white-paper step (a button: tap, or arrow keys + Enter). */
export const calibrationPhoto = (page: Page): Locator =>
  page.getByRole("button", { name: /Your photo: tap the white paper/ }).filter({ visible: true });

/** Tap a point of the photo on the white-paper step, given in fractions of the photo. */
export async function tapPhoto(page: Page, point: { x: number; y: number }) {
  const img = calibrationPhoto(page).locator("img");
  const box = await img.boundingBox();
  if (!box) throw new Error("calibration photo not visible");
  await img.click({ position: { x: point.x * box.width, y: point.y * box.height } });
}

/** Wait for the analysis to reach the white-paper step. */
export async function reachCalibration(page: Page) {
  await expect(h1(page)).toHaveText(CALIBRATE_TITLE, { timeout: ANALYSIS_DONE_TIMEOUT_MS });
}

/**
 * Upload the close-up NASA portrait on the analysis page, wait for the analysis and skip the
 * white-paper step: ends on /quiz with the photo released.
 */
export async function analysePhoto(page: Page) {
  await page.goto("/analyze");
  await page.getByLabel("Choose a photo").filter({ visible: true }).setInputFiles(photos.closeUp());
  await reachCalibration(page);
  await page.getByRole("button", { name: "Skip: no paper in my photo" }).click();
  await expect(page).toHaveURL("/quiz");
}

/**
 * The same with a photo that has a sheet of white paper in it, calibrated on the white-paper
 * step: ends on /quiz with a calibrated result and the photo released.
 */
export async function analyseAndCalibrate(page: Page) {
  await page.goto("/analyze");
  await page
    .getByLabel("Choose a photo")
    .filter({ visible: true })
    .setInputFiles(photos.withPaper());
  await reachCalibration(page);
  await tapPhoto(page, photos.TAP.paper);
  await page.getByRole("button", { name: "Use these colours" }).click();
  await expect(page).toHaveURL("/quiz");
}

/** On /quiz: the four questions, up to the quiz summary. */
export async function answerQuiz(page: Page, answers: Answers) {
  await expect(page).toHaveURL("/quiz");
  for (const [i, label] of answers.entries()) {
    await page.getByRole("radio", { name: label, exact: true }).check();
    await page
      .getByRole("button", { name: i === answers.length - 1 ? "See my answers" : "Next" })
      .click();
  }
  await expect(page.getByRole("heading", { name: "Your answers" })).toBeVisible();
}

/** The whole flow, ending on /results. */
export async function reachResults(page: Page, answers: Answers = WARM) {
  await analysePhoto(page);
  await answerQuiz(page, answers);
  await page.getByRole("link", { name: "See my results" }).click();
  await expect(page).toHaveURL("/results");
  await expect(page.getByRole("heading", { name: "Metals for you" })).toBeVisible();
}
