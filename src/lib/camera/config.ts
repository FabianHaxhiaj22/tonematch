/**
 * Live camera capture (M7, SPEC §3, D-042). Named, commented constants only (SPEC §15 rule 8).
 * Timing and size values are heuristics chosen for mid-range and low-end phones.
 */
import { CHEEK_DISAGREEMENT_DELTA_E } from "@/lib/analysis/config";

/**
 * Camera request: the front camera, at most about Full HD. The captured frame is downscaled to
 * ANALYSIS_MAX_LONG_SIDE_PX (1600, src/lib/image) anyway, so asking for more only costs memory
 * and battery. `ideal`, never `exact`, so a camera that can't do it still starts.
 */
export const CAMERA_IDEAL_WIDTH = 1920;
export const CAMERA_IDEAL_HEIGHT = 1080;

/**
 * Long side, in pixels, of the small frame used for the live hints. The face detector works on a
 * small input anyway, and at 320 px one check costs a few tens of milliseconds even on a slow
 * phone, against several hundred for a full frame.
 */
export const PREVIEW_CHECK_LONG_SIDE_PX = 320;

/** Fastest pace for live checks: often enough that a hint follows a movement within a second. */
export const PREVIEW_CHECK_MIN_INTERVAL_MS = 800;

/** Slowest pace, for phones where one check takes long: the hints still update every few seconds. */
export const PREVIEW_CHECK_MAX_INTERVAL_MS = 3_000;

/**
 * The wait before the next check is this many times the last check's duration (clamped to the
 * interval range above), so the checks keep the worker busy at most 1 / 5 = 20% of the time and
 * a slow phone automatically checks less often.
 */
export const PREVIEW_CHECK_DUTY_FACTOR = 5;

/**
 * A new hint is shown only after this many checks in a row agree, so the text doesn't flicker
 * while the user moves. (The first hint after the camera starts shows at once.)
 */
export const HINT_STABLE_CHECKS = 2;

/**
 * Face width, as a fraction of the frame width, above which the hint asks to move back a little:
 * the oval guide is ~62% of the frame width, and a face much wider than that is cut off at the
 * edges on some phones. (Too small is the quality gate's FACE_TOO_SMALL, the same 25% as photos.)
 */
export const FACE_MAX_WIDTH_FRACTION = 0.8;

/**
 * Largest distance of the face centre from the frame centre, as a fraction of the frame size
 * (per axis), before the hint asks to centre the face in the oval.
 */
export const FACE_MAX_CENTRE_OFFSET_FRACTION = 0.18;

/**
 * Uneven light: the cheeks' median lightness differs by more than this (|ΔL*|). The same number
 * as the analysis' cheek-disagreement limit (CHEEK_DISAGREEMENT_DELTA_E, ΔE 6), applied to the
 * lightness part only, so the hint asks to face the window for the side light that the analysis
 * would count against the photo. (A first version compared the two halves of the whole face
 * oval; hair and jaw shadow made a studio portrait read as side-lit, D-042.)
 */
export const FACE_MAX_CHEEK_LIGHTNESS_DIFF = CHEEK_DISAGREEMENT_DELTA_E;

/**
 * Fewest pixels per cheek needed to judge uneven light; below this (a small face in the 320 px
 * preview frame) the check is skipped.
 */
export const FACE_CHEEK_MIN_PIXELS = 40;

/** JPEG quality for the captured frame. 0.95 keeps colour blocks smooth; the file stays small. */
export const CAPTURE_JPEG_QUALITY = 0.95;
