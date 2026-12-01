/**
 * Camera device choices (M7, D-042). Pure.
 */
import { ANALYSIS_MAX_LONG_SIDE_PX, fitLongSide, type FittedSize } from "@/lib/image";
import { CAMERA_IDEAL_HEIGHT, CAMERA_IDEAL_WIDTH, PREVIEW_CHECK_LONG_SIDE_PX } from "./config";

/**
 * Constraints for `getUserMedia`: video only (never the microphone), a given camera when flipping,
 * otherwise the front camera. Sizes are `ideal`, so any camera starts.
 */
export function cameraConstraints(deviceId?: string): MediaStreamConstraints {
  const size = { width: { ideal: CAMERA_IDEAL_WIDTH }, height: { ideal: CAMERA_IDEAL_HEIGHT } };
  return {
    audio: false,
    video: deviceId ? { ...size, deviceId: { exact: deviceId } } : { ...size, facingMode: "user" },
  };
}

/**
 * Show the live view mirrored, like a mirror, unless the camera says it faces away from the user.
 * Laptop webcams usually report no facing mode; they face the user, so they are mirrored too. The
 * captured photo itself is never mirrored.
 */
export function shouldMirror(facingMode: string | undefined): boolean {
  return facingMode !== "environment";
}

/** The camera after `currentId` in the list (wrapping), for the flip button; null with fewer than 2. */
export function nextCameraId(ids: readonly string[], currentId: string | undefined): string | null {
  if (ids.length < 2) return null;
  const i = currentId ? ids.indexOf(currentId) : -1;
  return ids[(i + 1) % ids.length]!;
}

/** Size to draw a captured frame at: the analysis size (D-035), never enlarged. */
export function captureSize(videoWidth: number, videoHeight: number): FittedSize {
  return fitLongSide(videoWidth, videoHeight, ANALYSIS_MAX_LONG_SIDE_PX);
}

/** Size of the small frame for a live check. */
export function previewSize(videoWidth: number, videoHeight: number): FittedSize {
  return fitLongSide(videoWidth, videoHeight, PREVIEW_CHECK_LONG_SIDE_PX);
}
