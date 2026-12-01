/**
 * Why the camera couldn't start, from the error `getUserMedia` throws (M7, D-042). Pure.
 *
 * Error names follow the Media Capture and Streams spec (https://w3c.github.io/mediacapture-main/
 * #dom-mediadevices-getusermedia) plus the older Chrome names some browsers still use.
 */

export type CameraProblem =
  /** The user (or the browser's settings) refused camera access. */
  | "denied"
  /** No camera, or none that matches the request. */
  | "notFound"
  /** A camera exists but couldn't start: another app or tab is using it, or the OS blocked it. */
  | "inUse"
  /** No camera API here: an old browser, or a page not served over HTTPS. */
  | "unsupported"
  | "unknown";

const BY_NAME: Record<string, CameraProblem> = {
  NotAllowedError: "denied",
  PermissionDeniedError: "denied",
  SecurityError: "denied",
  NotFoundError: "notFound",
  DevicesNotFoundError: "notFound",
  OverconstrainedError: "notFound",
  ConstraintNotSatisfiedError: "notFound",
  NotReadableError: "inUse",
  TrackStartError: "inUse",
  AbortError: "inUse",
};

/** Classify a `getUserMedia` (or `play()`) failure. */
export function cameraProblem(err: unknown): CameraProblem {
  const name =
    typeof err === "object" && err !== null && "name" in err ? String(err.name) : undefined;
  return (name && BY_NAME[name]) || "unknown";
}

/** Whether this browser can ask for the camera at all (secure context + the API). */
export function cameraSupported(
  nav: { mediaDevices?: { getUserMedia?: unknown } } | undefined,
): boolean {
  return typeof nav?.mediaDevices?.getUserMedia === "function";
}
