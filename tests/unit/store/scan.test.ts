import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  finishPhotoStep,
  retryAnalysis,
  runAnalysis,
  setAnalyserForTests,
} from "@/features/analyze/runAnalysis";
import { LandmarkerError } from "@/features/analyze/landmarkerClient";
import { useAnalysisStore } from "@/store/analysis";
import { useFlowStore } from "@/store/flow";
import { scanIsEmpty, useScanStore } from "@/store/scan";
import { fakeAnalyser, geometry, NO_FACE, PASSED, READINGS, type Call } from "../analyze/fakes";

let calls: Call[];
const scan = () => useScanStore.getState();
const flush = () => act(async () => {});

function choose() {
  useFlowStore.getState().setPhoto(new File(["x"], "me.jpg", { type: "image/jpeg" }));
  return useFlowStore.getState().photo!;
}

/** Start an analysis and let the worker post its scan drawing and a passed result. */
async function scanned() {
  const p = choose();
  void runAnalysis(p);
  const call = calls.at(-1)!;
  call.progress("finding-face");
  call.scan(geometry());
  call.progress("checking");
  call.resolve(PASSED, undefined, READINGS);
  await flush();
  return p;
}

beforeEach(() => {
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const fake = fakeAnalyser();
  calls = fake.calls;
  setAnalyserForTests(fake.analyser);
  useFlowStore.setState({ photo: null });
  useAnalysisStore.getState().reset();
  scan().clear();
});
afterEach(() => {
  setAnalyserForTests(null);
  vi.restoreAllMocks();
});

describe("the scan store", () => {
  it("records steps once each, in order, and the result", () => {
    scan().start(0);
    scan().stage("finding-face", 10);
    scan().stage("finding-face", 20);
    scan().stage("checking", 30);
    expect(scan().events).toEqual([
      { step: "prepare", at: 0 },
      { step: "face", at: 10 },
      { step: "check", at: 30 },
    ]);
    scan().finish(READINGS, 40);
    expect(scan().doneAt).toBe(40);
    scan().skip();
    scan().markPlayed();
    scan().markPlayed();
    expect(scan()).toMatchObject({ skipped: true, played: true });
    scan().start(50);
    expect(scan()).toMatchObject({ skipped: false, played: false, readings: null, doneAt: null });
    scan().clear();
    expect(scanIsEmpty(scan())).toBe(true);
  });
});

describe("runAnalysis fills the scan store", () => {
  it("keeps the drawing, the stages and the readings while the photo is held", async () => {
    await scanned();
    expect(scan().geometry?.points.length).toBe(6);
    expect(scan().readings).toEqual(READINGS);
    expect(scan().events.map((e) => e.step)).toEqual(["prepare", "face", "check"]);
    expect(scan().doneAt).not.toBeNull();
  });

  it("ignores a drawing that arrives for a photo already replaced", async () => {
    choose();
    const first = useFlowStore.getState().photo!;
    void runAnalysis(first);
    const stale = calls.at(-1)!;
    choose();
    stale.scan(geometry());
    stale.resolve(PASSED, undefined, READINGS);
    await flush();
    expect(scanIsEmpty(scan())).toBe(true);
  });
});

describe("the scan data is cleared with the photo", () => {
  it("'Use' or 'Skip' on the white-paper step", async () => {
    await scanned();
    finishPhotoStep();
    expect(useFlowStore.getState().photo).toBeNull();
    expect(scanIsEmpty(scan())).toBe(true);
    // The summary (numbers only) stays for the result.
    expect(useAnalysisStore.getState().phase.status).toBe("done");
  });

  it("a photo that can't be used", async () => {
    const p = choose();
    void runAnalysis(p);
    calls.at(-1)!.resolve(NO_FACE);
    await flush();
    expect(useFlowStore.getState().photo).toBeNull();
    expect(scanIsEmpty(scan())).toBe(true);
  });

  it("another photo, 'Choose another photo' and 'Start again'", async () => {
    await scanned();
    choose();
    expect(scanIsEmpty(scan())).toBe(true);

    await scanned();
    useFlowStore.getState().chooseAnother();
    expect(scanIsEmpty(scan())).toBe(true);

    await scanned();
    useFlowStore.getState().startOver();
    expect(scanIsEmpty(scan())).toBe(true);
  });

  it("leaving /analyze (clearPhoto), even when the photo is already gone", async () => {
    await scanned();
    useFlowStore.getState().clearPhoto();
    expect(scanIsEmpty(scan())).toBe(true);
    // Left-over data without a photo is cleared too.
    useScanStore.setState({ readings: READINGS });
    useFlowStore.getState().clearPhoto();
    expect(scanIsEmpty(scan())).toBe(true);
  });

  it("retrying after a failed load starts from nothing", async () => {
    const p = choose();
    void runAnalysis(p);
    const call = calls.at(-1)!;
    call.scan(geometry());
    call.reject(new LandmarkerError("model", "nope"));
    await flush();
    retryAnalysis();
    expect(scan().geometry).toBeNull();
    expect(scan().events.map((e) => e.step)).toEqual(["prepare"]);
  });
});

describe("never written to the console (privacy)", () => {
  it("a whole scan, its clearing and a blocked photo log nothing", async () => {
    const spies = (["log", "info", "warn", "error", "debug", "trace", "table", "dir"] as const).map(
      (m) => vi.spyOn(console, m).mockImplementation(() => {}),
    );
    await scanned();
    finishPhotoStep();
    const p = choose();
    void runAnalysis(p);
    calls.at(-1)!.resolve(NO_FACE);
    await flush();
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});
