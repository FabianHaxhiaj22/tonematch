import { MAX_JPEG_SEGMENTS, MAX_PHOTO_PIXELS } from "./config";
import type { AcceptedFormat } from "./fileType";

/**
 * A photo's pixel size, read from its header without decoding it: decoding is what costs the
 * memory (four bytes a pixel), so the limit has to be checked first. Pure: the caller supplies
 * the bytes. Null when the header can't be read; decoding such a file then fails or succeeds as
 * before.
 */
export type ImageSize = { width: number; height: number };
export type ReadBytes = (start: number, length: number) => Promise<Uint8Array>;

const u16 = (b: Uint8Array, i: number) => (b[i]! << 8) | b[i + 1]!;
const u32 = (b: Uint8Array, i: number) => u16(b, i) * 0x10000 + u16(b, i + 2);
const le = (b: Uint8Array, i: number, count: number) =>
  b.subarray(i, i + count).reduce((n, byte, k) => n + byte * 256 ** k, 0);
const sized = (width: number, height: number): ImageSize | null =>
  width > 0 && height > 0 ? { width, height } : null;

/** Start-of-frame markers: C0–CF except DHT (C4), JPG (C8) and DAC (CC). */
const isFrame = (marker: number) =>
  marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

/** Walk the segments to the first frame header; metadata before it can be large. */
async function jpegSize(read: ReadBytes): Promise<ImageSize | null> {
  let at = 2; // after the start-of-image marker
  for (let i = 0; i < MAX_JPEG_SEGMENTS; i++) {
    const head = await read(at, 9);
    if (head.length < 4 || head[0] !== 0xff) return null;
    const marker = head[1]!;
    if (marker === 0xff)
      at += 1; // fill byte
    else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8))
      at += 2; // no payload
    else if (marker === 0xd9 || marker === 0xda)
      return null; // image data, and no frame yet
    else if (isFrame(marker)) {
      return head.length < 9 ? null : sized(u16(head, 7), u16(head, 5));
    } else {
      const length = u16(head, 2);
      if (length < 2) return null;
      at += 2 + length;
    }
  }
  return null;
}

/** The first chunk is IHDR: width and height follow its name. */
async function pngSize(read: ReadBytes): Promise<ImageSize | null> {
  const b = await read(16, 8);
  return b.length < 8 ? null : sized(u32(b, 0), u32(b, 4));
}

/** The first chunk says which of the three WebP layouts it is. */
async function webpSize(read: ReadBytes): Promise<ImageSize | null> {
  const b = await read(12, 18);
  if (b.length < 18) return null;
  const chunk = String.fromCharCode(...b.subarray(0, 4));
  const data = b.subarray(8);
  if (chunk === "VP8X") return sized(le(data, 4, 3) + 1, le(data, 7, 3) + 1);
  if (chunk === "VP8 ") return sized(le(data, 6, 2) & 0x3fff, le(data, 8, 2) & 0x3fff);
  if (chunk === "VP8L") {
    const bits = le(data, 1, 4);
    return sized((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
  }
  return null;
}

export function readImageSize(format: AcceptedFormat, read: ReadBytes): Promise<ImageSize | null> {
  if (format === "jpeg") return jpegSize(read);
  return format === "png" ? pngSize(read) : webpSize(read);
}

export function exceedsPixelLimit({ width, height }: ImageSize): boolean {
  return width * height > MAX_PHOTO_PIXELS;
}
