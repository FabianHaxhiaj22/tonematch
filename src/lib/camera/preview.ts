/**
 * The quick check behind the live camera hints (M7, D-042): the photo quality gate (SPEC §6.1)
 * on a small preview frame, plus where the face is and whether its cheeks are lit unevenly.
 * Pure; runs in the worker, so the frame's pixels never reach the page. Returns numbers only.
 */
import { boundingBox, type Point } from "@/lib/analysis/geometry";
import { rasterizePolygon, type RgbaImage } from "@/lib/analysis/image";
import { assessQuality, type QualityFace } from "@/lib/analysis/quality";
import { buildSkinRegions, faceOutline } from "@/lib/analysis/regions";
import { pixelLab } from "@/lib/analysis/sampler";
import { median } from "@/lib/analysis/stats";
import { FACE_CHEEK_MIN_PIXELS } from "./config";
import type { PreviewCheck } from "./hints";

export function checkPreviewFrame(img: RgbaImage, faces: readonly QualityFace[]): PreviewCheck {
  if (faces.length !== 1) return { faces: faces.length, issues: [], face: null };
  const quality = assessQuality(img, faces);
  const landmarks = faces[0]!.landmarksPx;
  const box = boundingBox(faceOutline(landmarks).oval);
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
      cheekLightnessDiff: cheekLightnessDiff(img, landmarks),
    },
  };
}

/**
 * |ΔL*| between the median lightness of the left and right cheek regions (the same regions the
 * analysis samples, SPEC §6.2): side light shows up as one cheek much darker than the other.
 * Null when either cheek has fewer than FACE_CHEEK_MIN_PIXELS pixels in this frame.
 */
export function cheekLightnessDiff(img: RgbaImage, landmarks: readonly Point[]): number | null {
  const regions = buildSkinRegions(landmarks);
  const lightness = (poly: Point[]) =>
    Array.from(rasterizePolygon(poly, img.width, img.height), (i) => pixelLab(img, i).L);
  const left = lightness(regions.leftCheek);
  const right = lightness(regions.rightCheek);
  if (left.length < FACE_CHEEK_MIN_PIXELS || right.length < FACE_CHEEK_MIN_PIXELS) return null;
  return Math.abs(median(left) - median(right));
}
