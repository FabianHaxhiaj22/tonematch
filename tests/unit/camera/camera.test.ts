import { describe, expect, it } from "vitest";
import {
  CAMERA_HINTS,
  FACE_MAX_WIDTH_FRACTION,
  HINT_STABLE_CHECKS,
  INITIAL_HINT_STATE,
  PREVIEW_CHECK_DUTY_FACTOR,
  PREVIEW_CHECK_MAX_INTERVAL_MS,
  PREVIEW_CHECK_MIN_INTERVAL_MS,
  cameraConstraints,
  cameraProblem,
  cameraSupported,
  captureSize,
  hintFor,
  nextCameraId,
  nextCheckDelay,
  nextHintState,
  previewSize,
  shouldMirror,
  type CameraHint,
  type PreviewCheck,
} from "@/lib/camera";
import { ANALYSIS_MAX_LONG_SIDE_PX } from "@/lib/image";

describe("cameraProblem (getUserMedia errors, D-042)", () => {
  it.each([
    ["NotAllowedError", "denied"],
    ["PermissionDeniedError", "denied"],
    ["SecurityError", "denied"],
    ["NotFoundError", "notFound"],
    ["DevicesNotFoundError", "notFound"],
    ["OverconstrainedError", "notFound"],
    ["ConstraintNotSatisfiedError", "notFound"],
    ["NotReadableError", "inUse"],
    ["TrackStartError", "inUse"],
    ["AbortError", "inUse"],
    ["TypeError", "unknown"],
  ])("%s → %s", (name, problem) => {
    expect(cameraProblem(new DOMException("x", name))).toBe(problem);
    expect(cameraProblem({ name })).toBe(problem);
  });

  it.each([null, undefined, "NotAllowedError", 42, {}])("unknown for %j", (err) => {
    expect(cameraProblem(err)).toBe("unknown");
  });
});

describe("cameraSupported", () => {
  it("needs navigator.mediaDevices.getUserMedia (secure context, modern browser)", () => {
    expect(cameraSupported({ mediaDevices: { getUserMedia: () => undefined } })).toBe(true);
    expect(cameraSupported({ mediaDevices: {} })).toBe(false);
    expect(cameraSupported({})).toBe(false);
    expect(cameraSupported(undefined)).toBe(false);
  });
});

describe("camera constraints and devices", () => {
  it("asks for the front camera, video only, with ideal (never exact) sizes", () => {
    const c = cameraConstraints();
    expect(c.audio).toBe(false);
    expect(c.video).toMatchObject({ facingMode: "user", width: { ideal: 1920 } });
    expect(JSON.stringify(c)).not.toContain("exact");
  });

  it("asks for a given camera when flipping", () => {
    expect(cameraConstraints("cam-2").video).toMatchObject({ deviceId: { exact: "cam-2" } });
    expect(cameraConstraints("cam-2").video).not.toHaveProperty("facingMode");
  });

  it("mirrors the live view unless the camera faces away", () => {
    expect(shouldMirror("user")).toBe(true);
    expect(shouldMirror(undefined)).toBe(true); // laptop webcams report nothing
    expect(shouldMirror("environment")).toBe(false);
  });

  it("flips to the next camera, wrapping; none with a single camera", () => {
    expect(nextCameraId(["a", "b", "c"], "a")).toBe("b");
    expect(nextCameraId(["a", "b", "c"], "c")).toBe("a");
    expect(nextCameraId(["a", "b"], undefined)).toBe("a");
    expect(nextCameraId(["a", "b"], "gone")).toBe("a");
    expect(nextCameraId(["a"], "a")).toBeNull();
    expect(nextCameraId([], undefined)).toBeNull();
  });

  it("captures at the analysis size and checks at the preview size, never enlarging", () => {
    expect(captureSize(1920, 1080)).toMatchObject({
      width: ANALYSIS_MAX_LONG_SIDE_PX,
      height: 900,
    });
    expect(captureSize(720, 1280)).toMatchObject({ width: 720, height: 1280, scale: 1 });
    expect(previewSize(1080, 1920)).toMatchObject({ width: 180, height: 320 });
  });
});

const face = (
  box: Partial<NonNullable<PreviewCheck["face"]>["box"]> = {},
  diff: number | null = 1,
) => ({
  box: { x: 0.3, y: 0.25, width: 0.4, height: 0.5, ...box },
  cheekLightnessDiff: diff,
});
const check = (over: Partial<PreviewCheck> = {}): PreviewCheck => ({
  faces: 1,
  issues: [],
  face: face(),
  ...over,
});

describe("hintFor (live hints, D-042)", () => {
  it.each<[string, PreviewCheck, CameraHint]>([
    ["no face", check({ faces: 0, face: null }), "noFace"],
    ["two faces", check({ faces: 2, face: null }), "oneFace"],
    ["small face", check({ issues: ["FACE_TOO_SMALL"] }), "closer"],
    [
      "face too wide",
      check({ face: face({ x: 0.05, width: FACE_MAX_WIDTH_FRACTION + 0.05 }) }),
      "back",
    ],
    ["face off to the side", check({ face: face({ x: 0.55 }) }), "centre"],
    ["face too high", check({ face: face({ y: 0 }) }), "centre"],
    ["too dark", check({ issues: ["TOO_DARK"] }), "dark"],
    ["too bright", check({ issues: ["TOO_BRIGHT"] }), "bright"],
    ["side light (one cheek darker)", check({ face: face({}, 12) }), "window"],
    ["lamp colour", check({ issues: ["COLOR_CAST"] }), "window"],
    ["head turned", check({ issues: ["HEAD_TILTED"] }), "straight"],
    ["blur alone is ignored", check({ issues: ["BLURRY"] }), "ready"],
    ["all good", check(), "ready"],
    ["cheeks too small to judge", check({ face: face({}, null) }), "ready"],
  ])("%s → %s", (_, c, hint) => {
    expect(hintFor(c)).toBe(hint);
  });

  it("frames the face before judging the light, and the light before the angle", () => {
    expect(hintFor(check({ issues: ["FACE_TOO_SMALL", "TOO_DARK", "HEAD_TILTED"] }))).toBe(
      "closer",
    );
    expect(hintFor(check({ issues: ["TOO_DARK", "HEAD_TILTED"], face: face({ x: 0.6 }) }))).toBe(
      "centre",
    );
    expect(hintFor(check({ issues: ["COLOR_CAST", "HEAD_TILTED"] }))).toBe("window");
  });

  it("every hint is reachable", () => {
    const seen = new Set<CameraHint>();
    const cases: PreviewCheck[] = [
      check({ faces: 0, face: null }),
      check({ faces: 2, face: null }),
      check({ issues: ["FACE_TOO_SMALL"] }),
      check({ face: face({ x: 0.05, width: 0.9 }) }),
      check({ face: face({ x: 0.6 }) }),
      check({ issues: ["TOO_DARK"] }),
      check({ issues: ["TOO_BRIGHT"] }),
      check({ issues: ["COLOR_CAST"] }),
      check({ issues: ["HEAD_TILTED"] }),
      check(),
    ];
    for (const c of cases) seen.add(hintFor(c));
    expect([...seen].sort()).toEqual([...CAMERA_HINTS].sort());
  });
});

describe("nextHintState (steady hints)", () => {
  it("shows the first hint at once", () => {
    expect(nextHintState(INITIAL_HINT_STATE, "noFace").shown).toBe("noFace");
  });

  it(`switches only after ${HINT_STABLE_CHECKS} checks in a row agree`, () => {
    let s = nextHintState(INITIAL_HINT_STATE, "closer");
    s = nextHintState(s, "ready");
    expect(s.shown).toBe("closer");
    s = nextHintState(s, "ready");
    expect(s.shown).toBe("ready");
  });

  it("a flicker back to the shown hint resets the candidate", () => {
    let s = nextHintState(INITIAL_HINT_STATE, "closer");
    s = nextHintState(s, "ready");
    s = nextHintState(s, "closer");
    expect(s).toEqual({ shown: "closer", candidate: null, count: 0 });
    s = nextHintState(s, "ready");
    expect(s.shown).toBe("closer");
  });

  it("a different candidate starts counting again", () => {
    let s = nextHintState(INITIAL_HINT_STATE, "closer");
    s = nextHintState(s, "ready");
    s = nextHintState(s, "dark");
    expect(s).toEqual({ shown: "closer", candidate: "dark", count: 1 });
  });

  it("with stableChecks 1 every new hint shows at once", () => {
    const s = nextHintState({ shown: "closer", candidate: null, count: 0 }, "ready", 1);
    expect(s.shown).toBe("ready");
  });
});

describe("nextCheckDelay (pacing on slow phones)", () => {
  it("waits at least the minimum interval", () => {
    expect(nextCheckDelay(10)).toBe(PREVIEW_CHECK_MIN_INTERVAL_MS);
    expect(nextCheckDelay(0)).toBe(PREVIEW_CHECK_MIN_INTERVAL_MS);
  });

  it("scales with a slow check, up to the maximum", () => {
    expect(nextCheckDelay(400)).toBe(400 * PREVIEW_CHECK_DUTY_FACTOR);
    expect(nextCheckDelay(5_000)).toBe(PREVIEW_CHECK_MAX_INTERVAL_MS);
    expect(nextCheckDelay(Number.NaN)).toBe(PREVIEW_CHECK_MAX_INTERVAL_MS);
  });
});
