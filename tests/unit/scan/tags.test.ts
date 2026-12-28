import { describe, expect, it } from "vitest";
import { overlaps, placeTags, type TagInputs } from "@/lib/scan";
import { TAG_SCREEN_MARGIN_PX } from "@/lib/scan/config";

const size = (width: number) => ({ width, height: 24 });
/** A face `scale` of the photo wide, with its middle at `x`. */
const tagsFor = (x: number, scale: number): [TagInputs, { left: number; right: number }] => [
  {
    above: { x, y: 0.3, size: size(82) },
    left: { x: x - scale / 4, y: 0.4, size: size(116) },
    right: { x: x + scale / 4, y: 0.41, size: size(108) },
  },
  { left: x - scale / 2, right: x + scale / 2 },
];

describe("placeTags", () => {
  // [name, photo, free room at each side]
  const photos = [
    ["a tall photo on a small phone", { width: 118, height: 211 }, 121],
    ["a 3:4 photo on a large phone", { width: 210, height: 281 }, 101],
    ["a wide photo that fills the screen", { width: 288, height: 162 }, 16],
  ] as const;

  for (const [name, photo, side] of photos) {
    for (const x of [0.15, 0.5, 0.85]) {
      it(`keeps the names apart and on the screen: ${name}, face at ${x}`, () => {
        const [tags, face] = tagsFor(x, 0.3);
        const { above, left, right } = placeTags(tags, photo, side, face);
        expect(overlaps(left, right)).toBe(false);
        expect(overlaps(above, left)).toBe(false);
        expect(overlaps(above, right)).toBe(false);
        for (const b of [above, left, right]) {
          expect(b.left).toBeGreaterThanOrEqual(TAG_SCREEN_MARGIN_PX - side);
          expect(b.left + b.width).toBeLessThanOrEqual(photo.width + side - TAG_SCREEN_MARGIN_PX);
        }
      });
    }
  }

  it("leaves the face free when there is room beside it", () => {
    const photo = { width: 118, height: 211 };
    const [tags, face] = tagsFor(0.5, 0.5);
    const { left, right } = placeTags(tags, photo, 121, face);
    expect(left.left + left.width).toBeLessThan(face.left * photo.width);
    expect(right.left).toBeGreaterThan(face.right * photo.width);
  });
});
