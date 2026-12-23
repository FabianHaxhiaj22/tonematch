import { defineConfig, devices } from "@playwright/test";
import { FAKE_CAMERA_FILE } from "./tests/e2e/support/fakeCamera";

// E2E runs against the production build (`pnpm build` first), as in CI (SPEC §9.5).
const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

/** Camera tests (M7) launch their own Chromium with a fake webcam playing a generated video. */
const CAMERA_SPEC = /camera\.spec\.ts/;

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["github"]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    // These tests check what the app's code does, so they run without the Content Security
    // Policy: under it, a request the code shouldn't make is blocked before a test can see it, and
    // the checks that a photo was released (a fetch of its blob: URL) would pass whatever happened.
    // headers.spec.ts turns the policy back on and runs the app under it (D-057).
    bypassCSP: true,
  },
  // Chromium only for now; WebKit (mobile Safari) is added later (SPEC §9.5).
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: CAMERA_SPEC },
    {
      name: "camera",
      testMatch: CAMERA_SPEC,
      use: {
        ...devices["Desktop Chrome"],
        // The full Chromium build in headless mode: the default headless shell has no camera
        // capture (getUserMedia rejects with NotSupportedError even with a fake device; D-042).
        channel: "chromium",
        launchOptions: {
          // No --use-fake-ui-for-media-stream: tests grant or withhold the permission themselves.
          args: [
            "--use-fake-device-for-media-stream",
            `--use-file-for-fake-video-capture=${FAKE_CAMERA_FILE}`,
          ],
        },
      },
    },
  ],
  webServer: {
    command: `pnpm start --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
