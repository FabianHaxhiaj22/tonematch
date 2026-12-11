import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

/**
 * Report-only performance checks (M7.5b): `pnpm perf:scan`, local only, never in CI. They print
 * numbers and don't fail on them. Same production server as the e2e tests (`pnpm build` first).
 */
export default defineConfig({
  ...base,
  testDir: "tests/perf",
  globalSetup: undefined,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
