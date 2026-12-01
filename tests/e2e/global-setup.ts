/**
 * Runs once before the e2e tests: writes the fake camera video that the `camera` project's
 * Chromium plays as its webcam (support/fakeCamera.ts, M7).
 */
import { writeFakeCamera } from "./support/fakeCamera";

export default function globalSetup(): void {
  writeFakeCamera();
}
