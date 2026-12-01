/**
 * A video for Chromium's fake camera (M7, D-042): `--use-fake-device-for-media-stream` with
 * `--use-file-for-fake-video-capture=<file>.y4m` plays this file as the webcam, looping. It is
 * built at test time from the public-domain NASA portrait (tests/fixtures/SOURCES.md) with a
 * sheet of "white paper" in the corner, so no video is committed. Y4M is raw 4:2:0 frames with a
 * one-line header (https://wiki.multimedia.cx/index.php/YUV4MPEG2); one frame is enough.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { cameraFrame } from "./photos";

/**
 * Outside test-results/, which Playwright empties at the start of a run (possibly after the
 * browser that reads this file was configured).
 */
export const FAKE_CAMERA_FILE = join(tmpdir(), "tonematch-e2e", "fake-camera.y4m");

/**
 * RGBA → Y4M, 4:2:0 with chroma averaged over 2 × 2 blocks, in **limited-range** BT.601
 * (Y 16–235, Cb/Cr 16–240): Chromium decodes camera I420 that way. A first version wrote full
 * range, which Chromium then expanded, so the paper's red channel came out clipped (D-042).
 */
export function toY4m(img: { width: number; height: number; data: Uint8Array }): Buffer {
  const { width: w, height: h, data } = img;
  if (w % 2 || h % 2) throw new Error("Y4M 4:2:0 needs even sides");
  const y = Buffer.alloc(w * h);
  const u = Buffer.alloc((w / 2) * (h / 2));
  const v = Buffer.alloc((w / 2) * (h / 2));
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const o = (py * w + px) * 4;
      y[py * w + px] = clamp(
        16 + (65.481 * data[o]! + 128.553 * data[o + 1]! + 24.966 * data[o + 2]!) / 255,
      );
    }
  }
  for (let by = 0; by < h / 2; by++) {
    for (let bx = 0; bx < w / 2; bx++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const) {
        const o = ((by * 2 + dy) * w + bx * 2 + dx) * 4;
        r += data[o]!;
        g += data[o + 1]!;
        b += data[o + 2]!;
      }
      r /= 4;
      g /= 4;
      b /= 4;
      u[by * (w / 2) + bx] = clamp(128 + (-37.797 * r - 74.203 * g + 112 * b) / 255);
      v[by * (w / 2) + bx] = clamp(128 + (112 * r - 93.786 * g - 18.214 * b) / 255);
    }
  }
  const header = Buffer.from(`YUV4MPEG2 W${w} H${h} F30:1 Ip A1:1 C420jpeg\n`, "ascii");
  return Buffer.concat([header, Buffer.from("FRAME\n", "ascii"), y, u, v]);
}

/** Write the fake camera video (Playwright globalSetup). */
export function writeFakeCamera(file = FAKE_CAMERA_FILE): string {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, toY4m(cameraFrame()));
  return file;
}
