/** Live camera capture (M7, D-042): device choices, error classes, live hints. Pure. */
export * from "./config";
export { captureSize, cameraConstraints, nextCameraId, previewSize, shouldMirror } from "./device";
export { cameraProblem, cameraSupported, type CameraProblem } from "./errors";
export {
  CAMERA_HINTS,
  hintFor,
  INITIAL_HINT_STATE,
  nextCheckDelay,
  nextHintState,
  type CameraHint,
  type HintState,
  type NormalizedBox,
  type PreviewCheck,
} from "./hints";
