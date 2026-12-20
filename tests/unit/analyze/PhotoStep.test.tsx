import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoStep } from "@/features/analyze/PhotoStep";
import { LandmarkerError } from "@/features/analyze/landmarkerClient";
import { setAnalyserForTests } from "@/features/analyze/runAnalysis";
import { useAnalysisStore } from "@/store/analysis";
import { useFlowStore } from "@/store/flow";
import { useLocaleStore } from "@/store/locale";
import {
  CALIBRATED,
  CALIBRATED_SUMMARY,
  fakeAnalyser,
  NO_FACE,
  PASSED,
  SMALL_AND_DARK,
  type CalibrateCall,
  type Call,
} from "./fakes";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
// The scan panel's pacing (M7.5b) is tested in ScanPanel.test.tsx and timeline.test.ts; here the
// panel moves with the worker's stages and finishes as soon as the result is in, so these tests
// see what follows straight away.
vi.mock("@/lib/scan/timeline", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/scan/timeline")>();
  const zero = { prepare: 0, load: 0, face: 0, check: 0, sample: 0, read: 0 };
  return {
    ...real,
    scanTimeline: (input: Parameters<typeof real.scanTimeline>[0]) =>
      real.scanTimeline({ ...input, now: Number.MAX_SAFE_INTEGER, minMs: zero }),
  };
});

let calls: Call[];
let calibrations: CalibrateCall[];
const photo = () => new File(["x"], "me.jpg", { type: "image/jpeg" });
const h1 = () => screen.getByRole("heading", { level: 1 });
const flush = () => act(async () => {});
const photoButton = () => screen.getByRole("button", { name: /Your photo: tap the white paper/ });

/** The photo is 100 × 200 px on screen at the top-left corner (jsdom has no layout). */
function placePhoto() {
  const img = photoButton().querySelector("img")!;
  vi.spyOn(img, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width: 100,
    height: 200,
  } as DOMRect);
}

async function reachCalibration() {
  const call = renderWithPhoto();
  call.resolve(PASSED);
  await flush();
  placePhoto();
}

beforeEach(() => {
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const fake = fakeAnalyser();
  calls = fake.calls;
  calibrations = fake.calibrations;
  setAnalyserForTests(fake.analyser);
  push.mockReset();
  act(() => {
    useFlowStore.setState({ photo: null });
    useAnalysisStore.getState().reset();
    useLocaleStore.getState().setLocale("en");
  });
});

afterEach(() => {
  setAnalyserForTests(null);
  vi.restoreAllMocks();
});

/** Render with a chosen photo; the analysis starts on mount. */
function renderWithPhoto() {
  act(() => useFlowStore.getState().setPhoto(photo()));
  render(<PhotoStep />);
  expect(calls).toHaveLength(1);
  return calls[0]!;
}

describe("PhotoStep (/analyze)", () => {
  it("without a photo, offers the picker and starts nothing", () => {
    render(<PhotoStep />);
    expect(h1()).toHaveTextContent("Choose a photo");
    expect(screen.getByLabelText("Choose a photo")).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("previews the photo and announces each stage in one live region", () => {
    const call = renderWithPhoto();
    expect(h1()).toHaveTextContent("Reading your colours");
    expect(screen.getByRole("img", { name: "The photo you chose" })).toHaveAttribute(
      "src",
      "blob:photo",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Preparing your photo…");

    act(() => call.progress("loading-model"));
    expect(screen.getByRole("status")).toHaveTextContent("Loading the analysis tool…");
    expect(screen.getByRole("status")).toHaveTextContent("A one-time download of about 8 MB.");

    act(() => call.progress("finding-face"));
    expect(screen.getByRole("status")).toHaveTextContent("Finding your face…");
    expect(screen.getByRole("status")).not.toHaveTextContent("download");
  });

  it("shows the slow-connection note when the store says so", () => {
    const call = renderWithPhoto();
    act(() => {
      call.progress("loading-model");
      useAnalysisStore.getState().markSlow();
    });
    expect(screen.getByRole("status")).toHaveTextContent("This is taking a while.");
  });

  it("a passed photo: the optional white-paper step, then 'Skip' releases it and goes on", async () => {
    const call = renderWithPhoto();
    call.resolve(PASSED);
    await flush();
    expect(h1()).toHaveTextContent("Correct the colours (optional)");
    expect(h1()).toHaveFocus();
    expect(screen.getByText("The photo passed every check.")).toBeInTheDocument();
    // The photo is still held for the tap, and nothing was released yet.
    expect(photoButton()).toBeInTheDocument();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Skip: no paper in my photo" }));
    expect(useFlowStore.getState().photo).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:photo");
    expect(push).toHaveBeenCalledWith("/quiz");
    // Coming back: analysed and removed, uncalibrated.
    expect(h1()).toHaveTextContent("Your photo was analysed and removed");
    expect(
      screen.queryByText("Colours corrected with the white paper you tapped."),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue to the questions" })).toHaveAttribute(
      "href",
      "/quiz",
    );
  });

  it("warnings: each with its tip; 'Analyse anyway' accepts them and goes to the quiz", async () => {
    const call = renderWithPhoto();
    call.resolve(SMALL_AND_DARK);
    await flush();
    expect(h1()).toHaveTextContent("Check your photo");
    expect(screen.getByText("Your face is small in the photo")).toBeInTheDocument();
    expect(screen.getByText("The photo is too dark")).toBeInTheDocument();
    expect(screen.getByText("Face a window in daylight, or add more light.")).toBeInTheDocument();
    // Two warnings (the step indicator's and the scan card's list items don't count).
    const items = screen
      .getAllByRole("listitem")
      .filter((li) => !li.closest("nav") && !li.closest("[data-testid=scan-summary]"));
    expect(items).toHaveLength(2);
    // The photo is still held for the white-paper step, so the note says so (not "removed").
    expect(
      screen.getByText(
        "Your photo is still only on this device. It's removed when you finish or skip the white-paper step.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/has been removed from this page/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Analyse anyway" }));
    expect(useAnalysisStore.getState().phase.status).toBe("done");
    expect(push).not.toHaveBeenCalled();
    expect(h1()).toHaveTextContent("Correct the colours (optional)");
    expect(
      screen.getByText("You chose to analyse it anyway, so your result will be less certain."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Skip: no paper in my photo" }));
    expect(push).toHaveBeenCalledWith("/quiz");
  });

  it("'Analyse anyway' without the photo (released meanwhile) goes straight to the quiz", async () => {
    const call = renderWithPhoto();
    call.resolve(SMALL_AND_DARK);
    await flush();
    act(() => useFlowStore.getState().clearPhoto());
    expect(screen.getByText(/has been removed from this page/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Analyse anyway" }));
    expect(push).toHaveBeenCalledWith("/quiz");
  });

  it("warnings: 'Choose another photo' goes back to the picker", async () => {
    const call = renderWithPhoto();
    call.resolve(SMALL_AND_DARK);
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "Choose another photo" }));
    expect(h1()).toHaveTextContent("Choose a photo");
    expect(h1()).toHaveFocus();
    expect(useAnalysisStore.getState().phase).toEqual({ status: "idle" });
  });

  it("blocking issues offer only another photo", async () => {
    const call = renderWithPhoto();
    call.resolve(NO_FACE);
    await flush();
    expect(h1()).toHaveTextContent("We couldn't use this photo");
    expect(screen.getByText(/We couldn't find a face/)).toBeInTheDocument();
    // A blocked photo is released at once.
    expect(screen.getByText(/has been removed from this page/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Analyse anyway" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Choose another photo" }));
    expect(h1()).toHaveTextContent("Choose a photo");
  });

  it("a failed load keeps the photo and offers 'Try again'", async () => {
    const call = renderWithPhoto();
    call.reject(new LandmarkerError("model", "404"));
    await flush();
    expect(h1()).toHaveTextContent("The analysis couldn't start");
    expect(useFlowStore.getState().photo).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(calls).toHaveLength(2);
    calls[1]!.resolve(PASSED);
    await flush();
    expect(h1()).toHaveTextContent("Correct the colours (optional)");
  });

  it("an unreadable photo says so and offers another", async () => {
    const call = renderWithPhoto();
    call.reject(new LandmarkerError("decode", "bad"));
    await flush();
    expect(h1()).toHaveTextContent("We couldn't read this photo");
    fireEvent.click(screen.getByRole("button", { name: "Choose another photo" }));
    expect(h1()).toHaveTextContent("Choose a photo");
  });

  it("records the analysed size on the page (for the orientation e2e test)", async () => {
    const call = renderWithPhoto();
    call.resolve(PASSED, { width: 768, height: 880 });
    await flush();
    expect(document.querySelector("[data-analysed-size]")).toHaveAttribute(
      "data-analysed-size",
      "768x880",
    );
  });

  it("offers the camera next to the upload", () => {
    render(<PhotoStep />);
    expect(screen.getByRole("heading", { name: "Use your camera" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take a photo" })).toBeInTheDocument();
    expect(screen.getByLabelText("Choose a photo")).toBeInTheDocument();
  });

  it("calibration: a tap is sent as fractions of the photo; before/after; 'Use these colours'", async () => {
    await reachCalibration();
    fireEvent.click(photoButton(), { detail: 1, clientX: 25, clientY: 150 });
    expect(screen.getByRole("status")).toHaveTextContent("Checking the paper…");
    expect(calibrations).toHaveLength(1);
    expect(calibrations[0]!.point).toEqual({ x: 0.25, y: 0.75 });
    expect(calibrations[0]!.photo).toBe(useFlowStore.getState().photo!.file);
    expect(screen.getByTestId("calibration-marker")).toHaveStyle({ left: "25%", top: "75%" });
    expect(screen.getByRole("button", { name: "Use these colours" })).toBeDisabled();

    calibrations[0]!.resolve(CALIBRATED);
    await flush();
    expect(screen.getByRole("status")).toHaveTextContent("The colours are corrected.");
    expect(screen.getByText("Before and after")).toBeInTheDocument();
    expect(screen.getByText("Paper")).toBeInTheDocument();
    expect(screen.getByText("Your skin")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Use these colours" }));
    const phase = useAnalysisStore.getState().phase;
    expect(phase.status === "done" && phase.summary).toEqual(CALIBRATED_SUMMARY);
    expect(useFlowStore.getState().photo).toBeNull();
    expect(push).toHaveBeenCalledWith("/quiz");
    expect(h1()).toHaveTextContent("Your photo was analysed and removed");
    expect(
      screen.getByText("Colours corrected with the white paper you tapped."),
    ).toBeInTheDocument();
  });

  it("calibration: Skip and Use never share a place; Use is disabled until a tap is accepted", async () => {
    await reachCalibration();
    const skip = screen.getByRole("button", { name: "Skip: no paper in my photo" });
    const use = screen.getByRole("button", { name: "Use these colours" });
    expect(use).toBeDisabled();
    const skipClass = skip.className;
    fireEvent.click(photoButton(), { detail: 1, clientX: 25, clientY: 150 });
    calibrations[0]!.resolve(CALIBRATED);
    await flush();
    // The same two buttons, in the same order, Skip unchanged: only Use is now enabled.
    const buttons = screen.getAllByRole("button").map((b) => b.textContent);
    expect(buttons.indexOf("Skip: no paper in my photo")).toBeLessThan(
      buttons.indexOf("Use these colours"),
    );
    expect(screen.getByRole("button", { name: "Skip: no paper in my photo" })).toBe(skip);
    expect(skip.className).toBe(skipClass);
    expect(screen.getByRole("button", { name: "Use these colours" })).toBe(use);
    expect(use).toBeEnabled();
    // A click on Skip after an accepted tap still keeps the first, uncalibrated result.
    fireEvent.click(skip);
    const phase = useAnalysisStore.getState().phase;
    expect(phase.status === "done" && phase.summary.evidence.calibrated).toBe(false);
    expect(push).toHaveBeenCalledWith("/quiz");
    expect(
      screen.queryByText("Colours corrected with the white paper you tapped."),
    ).not.toBeInTheDocument();
  });

  it("calibration: 'Undo' clears an accepted tap, disables Use and keeps focus on the photo", async () => {
    await reachCalibration();
    fireEvent.click(photoButton(), { detail: 1, clientX: 25, clientY: 150 });
    calibrations[0]!.resolve(CALIBRATED);
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "Undo, I didn't mean to tap" }));
    expect(screen.queryByText("Before and after")).not.toBeInTheDocument();
    expect(screen.queryByTestId("calibration-marker")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Use these colours" })).toBeDisabled();
    expect(photoButton()).toHaveFocus();
  });

  it("calibration: a new tap after an accepted one disables Use while it is checked", async () => {
    await reachCalibration();
    fireEvent.click(photoButton(), { detail: 1, clientX: 25, clientY: 150 });
    calibrations[0]!.resolve(CALIBRATED);
    await flush();
    fireEvent.click(photoButton(), { detail: 1, clientX: 10, clientY: 10 });
    expect(screen.getByRole("button", { name: "Use these colours" })).toBeDisabled();
  });

  it("calibration by keyboard: arrows move the marker, Enter checks that point", async () => {
    await reachCalibration();
    const button = photoButton();
    fireEvent.keyDown(button, { key: "ArrowLeft" });
    fireEvent.keyDown(button, { key: "ArrowDown" });
    fireEvent.keyDown(button, { key: "Tab" }); // not a move: ignored
    expect(screen.getByTestId("calibration-marker")).toHaveStyle({ left: "46%", top: "54%" });
    fireEvent.click(button, { detail: 0 }); // what Enter/Space dispatch
    expect(calibrations[0]!.point).toEqual({ x: 0.46, y: 0.54 });
  });

  it("calibration step: 'Choose another photo' releases it and goes back to the picker", async () => {
    await reachCalibration();
    fireEvent.click(screen.getByRole("button", { name: "Choose another photo" }));
    expect(useFlowStore.getState().photo).toBeNull();
    expect(useAnalysisStore.getState().phase).toEqual({ status: "idle" });
    expect(h1()).toHaveTextContent("Choose a photo");
    expect(push).not.toHaveBeenCalled();
  });

  it("calibration by keyboard without moving checks the centre", async () => {
    await reachCalibration();
    fireEvent.click(photoButton(), { detail: 0 });
    expect(calibrations[0]!.point).toEqual({ x: 0.5, y: 0.5 });
  });

  it.each([
    ["ON_FACE", "That's your face. Tap the white paper instead."],
    ["BACKGROUND", "That looks like the wall or background behind you."],
    ["TOO_DARK", "That spot is too dark to use as white."],
    ["CLIPPED", "That spot is so bright that its colour is lost."],
    ["GAINS_OUT_OF_RANGE", "That spot doesn't look like white paper."],
    ["OUTSIDE_IMAGE", "That spot doesn't look like white paper."],
    ["NOT_ANALYSED", "We couldn't check that spot."],
  ] as const)("calibration rejects %s with a friendly message", async (reason, text) => {
    await reachCalibration();
    fireEvent.click(photoButton(), { detail: 1, clientX: 50, clientY: 50 });
    calibrations[0]!.resolve({ ok: false, reason });
    await flush();
    expect(screen.getByRole("status")).toHaveTextContent(text);
    expect(screen.getByRole("button", { name: "Use these colours" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Skip: no paper in my photo" })).toBeEnabled();
  });

  it("calibration: a worker failure is reported, and the next tap tries again", async () => {
    await reachCalibration();
    fireEvent.click(photoButton(), { detail: 1, clientX: 50, clientY: 50 });
    calibrations[0]!.reject(new Error("crashed"));
    await flush();
    expect(screen.getByRole("status")).toHaveTextContent("We couldn't check that spot.");
    fireEvent.keyDown(photoButton(), { key: "ArrowUp" });
    expect(screen.getByRole("status")).toHaveTextContent("");
    fireEvent.click(photoButton(), { detail: 1, clientX: 10, clientY: 10 });
    expect(calibrations).toHaveLength(2);
  });

  it("calibration: taps while a check runs are ignored", async () => {
    await reachCalibration();
    fireEvent.click(photoButton(), { detail: 1, clientX: 50, clientY: 50 });
    fireEvent.click(photoButton(), { detail: 1, clientX: 60, clientY: 60 });
    fireEvent.keyDown(photoButton(), { key: "ArrowUp" }); // moves the marker, keeps checking
    expect(calibrations).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Checking the paper…");
  });

  it("speaks Albanian", async () => {
    act(() => useLocaleStore.getState().setLocale("sq"));
    const call = renderWithPhoto();
    call.resolve(SMALL_AND_DARK);
    await flush();
    expect(h1()).toHaveTextContent("Kontrollo foton");
    expect(screen.getByRole("button", { name: "Analizoje gjithsesi" })).toBeInTheDocument();
  });
});
