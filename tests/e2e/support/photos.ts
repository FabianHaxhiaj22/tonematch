/**
 * Test photos for the analysis e2e tests, derived at test time from the public-domain NASA
 * portrait (tests/fixtures/SOURCES.md), so no extra images are committed. Encoded with jpeg-js
 * (dev-only, D-022).
 */
import { readFileSync } from "node:fs";
import jpeg from "jpeg-js";

export const FIXTURE = "tests/fixtures/faces/nasa-watkins-2017.jpg";

type Rgba = { width: number; height: number; data: Uint8Array };
export type TestPhoto = { name: string; mimeType: string; buffer: Buffer };

const JPEG_QUALITY = 92;

let original: Rgba | null = null;
function decodeFixture(): Rgba {
  original ??= (() => {
    const raw = jpeg.decode(readFileSync(FIXTURE), { useTArray: true, formatAsRGBA: true });
    return { width: raw.width, height: raw.height, data: raw.data };
  })();
  return original;
}

/** Encode pixels only (never an exifBuffer, so orientation is exactly what each helper sets). */
const encode = (img: Rgba) =>
  Buffer.from(
    jpeg.encode({ width: img.width, height: img.height, data: Buffer.from(img.data) }, JPEG_QUALITY)
      .data,
  );

const photo = (name: string, buffer: Buffer): TestPhoto => ({
  name,
  mimeType: "image/jpeg",
  buffer,
});

/** The portrait as it is: passes every check except FACE_TOO_SMALL (a waist-up portrait). */
export const portrait = (): TestPhoto => photo("portrait.jpg", readFileSync(FIXTURE));

/**
 * Cropped around the face, so the face fills enough of the frame: no quality warnings.
 * The crop box is in fractions of the original (the face is centred near x 0.5, y 0.3).
 */
export function closeUp(): TestPhoto {
  const src = decodeFixture();
  const x0 = Math.round(src.width * 0.2);
  const y0 = Math.round(src.height * 0.05);
  const w = Math.round(src.width * 0.6);
  const h = Math.round(src.height * 0.55);
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const from = ((y0 + y) * src.width + x0) * 4;
    data.set(src.data.subarray(from, from + w * 4), y * w * 4);
  }
  return photo("close-up.jpg", encode({ width: w, height: h, data }));
}

/** A tall 9 : 16 crop, as a phone's own camera takes: narrow on the screen, with a small face. */
export function tall(): TestPhoto {
  const src = decodeFixture();
  const w = Math.round((src.height * 9) / 16);
  const x0 = Math.round((src.width - w) / 2);
  const data = new Uint8Array(w * src.height * 4);
  for (let y = 0; y < src.height; y++) {
    const from = (y * src.width + x0) * 4;
    data.set(src.data.subarray(from, from + w * 4), y * w * 4);
  }
  return photo("tall.jpg", encode({ width: w, height: src.height, data }));
}

/** Every channel scaled down (an underexposed shot): TOO_DARK. */
export function darkened(factor = 0.3): TestPhoto {
  const src = decodeFixture();
  const data = new Uint8Array(src.data.length);
  for (let i = 0; i < data.length; i++) data[i] = i % 4 === 3 ? 255 : src.data[i]! * factor;
  return photo("dark.jpg", encode({ ...src, data }));
}

/** A plain wall-like gradient: NO_FACE. */
export function noFace(width = 800, height = 1000): TestPhoto {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const v = 200 - Math.round((y / height) * 60);
      data.set([v, v - 8, v - 18, 255], o);
    }
  }
  return photo("wall.jpg", encode({ width, height, data }));
}

/** The close-up re-encoded sideways (as exifRotated) but WITHOUT the EXIF tag: a control. */
export function sidewaysWithoutExif(): TestPhoto {
  const r = exifRotated();
  // Only pixels: jpeg-js would otherwise write the decoded exifBuffer back into the file.
  const { width, height, data } = jpeg.decode(r.buffer, { useTArray: true, formatAsRGBA: true });
  return photo("sideways.jpg", encode({ width, height, data }));
}

/**
 * The close-up stored rotated a quarter turn anticlockwise, with EXIF Orientation = 6 ("rotate
 * 90° clockwise to display"), like a phone held upright. Decoded upright only if the app
 * applies EXIF orientation (D-035).
 */
export function exifRotated(): TestPhoto {
  const upright = jpeg.decode(closeUp().buffer, { useTArray: true, formatAsRGBA: true });
  const { width: w, height: h } = upright;
  // Stored image is h × w: stored (x, y) shows upright pixel (w − 1 − y, x).
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < w; y++) {
    for (let x = 0; x < h; x++) {
      const from = (x * w + (w - 1 - y)) * 4;
      data.set(upright.data.subarray(from, from + 4), (y * h + x) * 4);
    }
  }
  return photo("rotated.jpg", withExifOrientation(encode({ width: h, height: w, data }), 6));
}

/** Insert a minimal EXIF APP1 segment (IFD0 with one Orientation tag) right after SOI. */
export function withExifOrientation(jpg: Buffer, orientation: number): Buffer {
  const tiff = Buffer.alloc(26);
  tiff.write("MM", 0, "ascii"); // big-endian
  tiff.writeUInt16BE(42, 2);
  tiff.writeUInt32BE(8, 4); // IFD0 offset
  tiff.writeUInt16BE(1, 8); // one entry
  tiff.writeUInt16BE(0x0112, 10); // Orientation
  tiff.writeUInt16BE(3, 12); // SHORT
  tiff.writeUInt32BE(1, 14); // count
  tiff.writeUInt16BE(orientation, 18); // value, left-justified in the 4-byte field
  tiff.writeUInt32BE(0, 22); // no next IFD
  const payload = Buffer.concat([Buffer.from("Exif\0\0", "binary"), tiff]);
  const header = Buffer.from([0xff, 0xe1, 0, 0]);
  header.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([jpg.subarray(0, 2), header, payload, jpg.subarray(2)]);
}

// ─── M7: calibration targets and the fake camera frame (D-042) ──────────────────────────────

/** A rectangle in fractions of the image, filled with one colour. */
type Patch = { x0: number; y0: number; x1: number; y1: number; rgb: [number, number, number] };

/**
 * Pasted next to the face, below the shoulders' line: a sheet of white paper, a dark card (too
 * dark to calibrate) and a glare spot (clipped). None touches the face. The whole frame, paper
 * included, is then tinted by WARM_LIGHT, so the paper shows the scene's light the way real paper
 * would, and calibration takes the tint out of the skin too.
 */
export const PATCHES = {
  paper: { x0: 0.04, y0: 0.72, x1: 0.28, y1: 0.95, rgb: [240, 240, 240] },
  dark: { x0: 0.74, y0: 0.8, x1: 0.96, y1: 0.95, rgb: [34, 33, 36] },
  glare: { x0: 0.8, y0: 0.04, x1: 0.96, y1: 0.16, rgb: [255, 255, 255] },
} satisfies Record<string, Patch>;

/** Where to tap each patch, and the face (fractions of the image, for both helpers below). */
export const TAP = {
  paper: { x: 0.16, y: 0.84 },
  dark: { x: 0.85, y: 0.88 },
  glare: { x: 0.88, y: 0.1 },
  face: { x: 0.5, y: 0.42 },
} as const;

function crop(src: Rgba, x0: number, y0: number, w: number, h: number): Rgba {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const from = ((y0 + y) * src.width + x0) * 4;
    data.set(src.data.subarray(from, from + w * 4), y * w * 4);
  }
  return { width: w, height: h, data };
}

function paste(img: Rgba, patches: readonly Patch[]): Rgba {
  for (const p of patches) {
    for (let y = Math.round(p.y0 * img.height); y < Math.round(p.y1 * img.height); y++) {
      for (let x = Math.round(p.x0 * img.width); x < Math.round(p.x1 * img.width); x++) {
        img.data.set([...p.rgb, 255], (y * img.width + x) * 4);
      }
    }
  }
  return img;
}

/**
 * Per-channel factors of a mild warm lamp (blue down 12%): enough for a visible before/after on
 * the white-paper step, below the colour-cast warning (checked on the fixture: no COLOR_CAST).
 */
export const WARM_LIGHT = [1, 0.97, 0.88] as const;

function tint(img: Rgba, k: readonly [number, number, number]): Rgba {
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = Math.round(img.data[i]! * k[0]);
    img.data[i + 1] = Math.round(img.data[i + 1]! * k[1]);
    img.data[i + 2] = Math.round(img.data[i + 2]! * k[2]);
  }
  return img;
}

/**
 * The portrait cropped to 3 : 4 around the face (768 × 1024, the face's width as in closeUp, so no
 * quality warnings), with the three patches, under WARM_LIGHT. Used as the fake camera's picture.
 */
export function cameraFrame(): Rgba {
  const src = decodeFixture();
  return tint(paste(crop(src, 256, 80, 768, 1024), Object.values(PATCHES)), WARM_LIGHT);
}

/** The camera frame as an uploaded JPEG: for calibration tests without the camera. */
export const withPaper = (): TestPhoto => photo("with-paper.jpg", encode(cameraFrame()));
