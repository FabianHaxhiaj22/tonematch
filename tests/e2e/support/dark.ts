/**
 * Shared by the dark mode tests: the browser modes compared, and screenshots compared in memory
 * and never saved.
 */
import { expect, type Browser, type Page } from "@playwright/test";

export const MODES = ["normal", "dark device", "forced dark"] as const;
export type Mode = (typeof MODES)[number];

export const SIZES = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;

export const SAVED_ID = "0123456789abcdef0123456789abcdef";
/** Made-up numbers, not a person's reading. */
const SAVED = [
  {
    v: 1,
    id: SAVED_ID,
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

export const PAGES = [
  "/",
  "/analyze",
  "/quiz",
  "/results",
  "/my-results",
  `/my-results#id=${SAVED_ID}`,
  `/my-results?id=${SAVED_ID}`,
  "/guide",
  "/about",
  "/faq",
  "/contact",
  "/no-such-page",
];

export async function open(
  browser: Browser,
  mode: Mode,
  viewport: { width: number; height: number },
) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
    colorScheme: mode === "normal" ? "light" : "dark",
  });
  await context.addInitScript((s) => localStorage.setItem("tm-results", JSON.stringify(s)), SAVED);
  const page = await context.newPage();
  if (mode === "forced dark") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setAutoDarkModeOverride", { enabled: true });
  }
  return page;
}

export async function shot(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  return page.screenshot({ fullPage: true, animations: "disabled", caret: "hide" });
}

/** Compare by name, so a failure says which screen changed. */
export function changed(normal: Map<string, Buffer>, other: Map<string, Buffer>) {
  return [...normal].filter(([name, png]) => !other.get(name)!.equals(png)).map(([name]) => name);
}

/** Every screen in `normal` must be in the other runs, pixel for pixel. */
export function expectSame(runs: Map<Mode, Map<string, Buffer>>) {
  for (const mode of MODES.slice(1)) {
    expect.soft(changed(runs.get("normal")!, runs.get(mode)!), mode).toEqual([]);
  }
}
