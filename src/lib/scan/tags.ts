/**
 * Where the region names go around the face in the scan panel: beside the face and above it, never
 * on top of each other or past the edge of the screen, however small the photo is.
 */
import { TAG_GAP_PX, TAG_SCREEN_MARGIN_PX } from "./config";
import type { Size } from "./geometry";

export type Box = Size & { left: number; top: number };
export type TagInput = {
  /** The region's middle, 0–1 in the photo. */
  x: number;
  y: number;
  size: Size;
};
export type TagInputs = { above: TagInput; left: TagInput; right: TagInput };

/**
 * All results are in px from the photo's top left corner. `side` is the free room left and right
 * of the photo; `face` is the face's extent in the photo, 0–1.
 */
export function placeTags(
  tags: TagInputs,
  photo: Size,
  side: number,
  face: { left: number; right: number },
): Record<keyof TagInputs, Box> {
  const min = TAG_SCREEN_MARGIN_PX - side;
  const max = photo.width + side - TAG_SCREEN_MARGIN_PX;
  const box = (tag: TagInput, left: number, top: number): Box => ({
    ...tag.size,
    left: Math.max(min, Math.min(left, max - tag.size.width)),
    top,
  });
  const middle = (tag: TagInput) => tag.y * photo.height - tag.size.height / 2;

  const left = box(
    tags.left,
    face.left * photo.width - TAG_GAP_PX - tags.left.size.width,
    middle(tags.left),
  );
  const right = box(tags.right, face.right * photo.width + TAG_GAP_PX, middle(tags.right));
  // A face at the photo's edge: the two can only sit one under the other.
  if (overlaps(left, right)) right.top = left.top + left.height + TAG_GAP_PX;

  const above = box(
    tags.above,
    tags.above.x * photo.width - tags.above.size.width / 2,
    tags.above.y * photo.height - TAG_GAP_PX - tags.above.size.height,
  );
  for (const cheek of [left, right]) {
    if (overlaps(above, cheek)) above.top = cheek.top - TAG_GAP_PX - above.height;
  }
  return { above, left, right };
}

export const overlaps = (a: Box, b: Box) =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < b.top + b.height &&
  b.top < a.top + a.height;
