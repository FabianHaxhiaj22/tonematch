/** `pnpm e2e:dark`: every page and the analyse flow in normal, dark and forced dark mode (D-060). */
import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
  ...base,
  testMatch: /dark-mode\.full\.ts/,
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
