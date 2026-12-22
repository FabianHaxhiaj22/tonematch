import { describe, expect, it } from "vitest";
import {
  exceedsPixelLimit,
  MAX_PHOTO_PIXELS,
  readImageSize,
  type AcceptedFormat,
} from "@/lib/image";

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(
    parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)),
  );
const size = (format: AcceptedFormat, data: Uint8Array) =>
  readImageSize(format, async (start, length) => data.subarray(start, start + length));

const be16 = (n: number) => [n >> 8, n & 255];
const be32 = (n: number) => [...be16(n >>> 16), ...be16(n & 0xffff)];
const le = (n: number, count: number) =>
  Array.from({ length: count }, (_, i) => (n >>> (8 * i)) & 255);

const segment = (marker: number, payload: number[]) => [
  0xff,
  marker,
  ...be16(payload.length + 2),
  ...payload,
];
const sof = (marker: number, w: number, h: number) =>
  segment(marker, [8, ...be16(h), ...be16(w), 1, 1, 0x11, 0]);
const jpeg = (...segments: number[][]) => bytes([0xff, 0xd8], ...segments);

const png = (w: number, h: number) =>
  bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], be32(13), "IHDR", be32(w), be32(h));

const webp = (chunk: string, payload: number[]) =>
  bytes("RIFF", le(100, 4), "WEBP", chunk, le(payload.length, 4), payload);

describe("readImageSize", () => {
  it.each([
    ["baseline JPEG", jpeg(sof(0xc0, 8064, 6048))],
    ["progressive JPEG", jpeg(sof(0xc2, 8064, 6048))],
    [
      "JPEG with long metadata, tables and fill bytes before the frame",
      jpeg(
        segment(0xe1, new Array(60_000).fill(0)),
        segment(0xc4, [0, 0]),
        [0xff],
        sof(0xc0, 8064, 6048),
      ),
    ],
  ])("%s", async (_, data) => {
    expect(await size("jpeg", data)).toEqual({ width: 8064, height: 6048 });
  });

  it("reads PNG", async () => {
    expect(await size("png", png(20_000, 30_000))).toEqual({ width: 20_000, height: 30_000 });
  });

  it.each([
    ["lossy", webp("VP8 ", [0, 0, 0, 0x9d, 0x01, 0x2a, ...le(4000, 2), ...le(3000, 2)])],
    ["lossless", webp("VP8L", [0x2f, ...le(3999 | (2999 << 14), 4), 0, 0, 0, 0, 0])],
    ["extended", webp("VP8X", [0, 0, 0, 0, ...le(3999, 3), ...le(2999, 3)])],
  ])("reads %s WebP", async (_, data) => {
    expect(await size("webp", data)).toEqual({ width: 4000, height: 3000 });
  });

  it.each([
    ["a JPEG cut off before its frame", "jpeg", jpeg(segment(0xe0, [0, 0]))],
    ["a JPEG whose scan starts with no frame", "jpeg", jpeg(segment(0xda, [0]), sof(0xc0, 1, 1))],
    ["a JPEG with a bad segment length", "jpeg", bytes([0xff, 0xd8, 0xff, 0xe0, 0, 0])],
    ["a JPEG with junk between segments", "jpeg", bytes([0xff, 0xd8, 1, 2, 3, 4])],
    ["a JPEG with a zero height", "jpeg", jpeg(sof(0xc0, 100, 0))],
    ["a short PNG", "png", png(1, 1).subarray(0, 20)],
    ["a WebP with an unknown chunk", "webp", webp("ALPH", new Array(10).fill(0))],
    ["a short WebP", "webp", bytes("RIFF")],
  ] as const)("gives null for %s", async (_, format, data) => {
    expect(await size(format, data)).toBeNull();
  });
});

describe("exceedsPixelLimit", () => {
  it.each([
    [8000, 6000],
    [8064, 6048],
    [8192, 6144],
  ])("accepts a phone photo of %i × %i", (width, height) => {
    expect(exceedsPixelLimit({ width, height })).toBe(false);
  });

  it("rejects only above the limit", () => {
    expect(exceedsPixelLimit({ width: MAX_PHOTO_PIXELS, height: 1 })).toBe(false);
    expect(exceedsPixelLimit({ width: MAX_PHOTO_PIXELS + 1, height: 1 })).toBe(true);
    expect(exceedsPixelLimit({ width: 20_000, height: 20_000 })).toBe(true);
  });
});
