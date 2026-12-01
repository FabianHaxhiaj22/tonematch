/**
 * The quick check behind the live camera hints (M7, D-042): the photo quality gate (SPEC §6.1)
 * on a small preview frame, plus where the face is and whether one side of it is in shadow.
 * Pure; runs in the worker, so the frame's pixels never reach the page. Returns numbers only.
 */
import { boundingBox, type Point } from "@/lib/analysis/geometry";
import { lumaAt, rasterizePolygon, type RgbaImage } from "@/lib/analysis/image";
import { assessQuality, type QualityFace } from "@/lib/analysis/quality";
import { faceOutline } from "@/lib/analysis/regions";
import { median } from "@/lib/analysis/stats";
import { FACE_SIDE_MIN_PIXELS } from "./config";
import type { PreviewCheck } from "./hints";

export function checkPreviewFrame(img: RgbaImage, faces: readonly QualityFace[]): PreviewCheck {
  if (faces.length !== 1) return { faces: faces.length, issues: [], face: null };
  const quality = assessQuality(img, faces);
  const outline = faceOutline(faces[0]!.landmarksPx);
  const box = boundingBox(outline.oval);
  return {
    faces: 1,
    // A live preview is often blurred by movement for a moment; the captured photo is checked.
    issues: quality.issues.map((i) => i.code).filter((code) => code !== "BLURRY"),
    face: {
      box: {
        x: box.minX / img.width,
        y: box.minY / img.height,
        width: (box.maxX - box.minX) / img.width,
        height: (box.maxY - box.minY) / img.height,
      },
      sideLumaRatio: sideLumaRatio(img, outline.oval, (box.minX + box.maxX) / 2),
    },
  };
}

/**
 * Median luma of the darker half of the face oval ÷ that of the brighter half, split at `splitX`
 * (1 = evenly lit). Null when either half has fewer than FACE_SIDE_MIN_PIXELS pixels or is black.
 */
export function sideLumaRatio(
  img: RgbaImage,
  oval: readonly Point[],
  splitX: number,
): number | null {
  const left: number[] = [];
  const right: number[] = [];
  for (const i of rasterizePolygon([...oval], img.width, img.height)) {
    (i % img.width < splitX ? left : right).push(lumaAt(img, i));
  }
  if (left.length < FACE_SIDE_MIN_PIXELS || right.length < FACE_SIDE_MIN_PIXELS) return null;
  const a = median(left);
  const b = median(right);
  const brighter = Math.max(a, b);
  return brighter > 0 ? Math.min(a, b) / brighter : null;
}
