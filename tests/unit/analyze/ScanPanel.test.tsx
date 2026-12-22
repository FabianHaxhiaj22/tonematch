import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScanPanel } from "@/features/analyze/scan/ScanPanel";
import { ScanSummary } from "@/features/analyze/scan/ScanReadings";
import { photoReading, STEP_MIN_MS, STEP_MIN_MS_FIRST } from "@/lib/scan";
import { useLocaleStore } from "@/store/locale";
import { useScanStore } from "@/store/scan";
import { geometry, READINGS, SUMMARY } from "./fakes";

const PHOTO = { file: new File(["x"], "me.jpg"), url: "blob:photo" };
const scan = () => useScanStore.getState();
const total = Object.values(STEP_MIN_MS).reduce((a, b) => a + b, 0);
const steps = () =>
  within(screen.getByTestId("scan-steps"))
    .getAllByRole("listitem")
    .map((li) => li.getAttribute("data-state"));
/** Advance frame by frame, so React renders and re-schedules between animation frames. */
function advance(ms: number) {
  for (let t = 0; t < ms; t += 16) act(() => void vi.advanceTimersByTime(16));
}

/** The worker reaches every stage at once and the result is in (a fast analysis). */
function workerDone() {
  act(() => {
    scan().stage("finding-face", performance.now());
    scan().setGeometry(geometry());
    scan().stage("checking", performance.now());
    scan().stage("sampling", performance.now());
    scan().stage("reading", performance.now());
    scan().finish(READINGS, performance.now());
  });
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout"],
  });
  useLocaleStore.setState({ locale: "en" });
  scan().clear();
  useScanStore.setState({ seen: true }); // the short sequence; the first visit has its own test
  scan().start(performance.now());
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ScanPanel", () => {
  it("shows the photo, announces the step, and lists the steps without the download", () => {
    render(<ScanPanel photo={PHOTO} slow={false} summary={null} />);
    expect(screen.getByRole("img", { name: "The photo you chose" })).toHaveAttribute(
      "src",
      "blob:photo",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Preparing your photo…");
    expect(steps()).toEqual(["active", "pending", "pending", "pending", "pending"]);
    expect(screen.getByTestId("scan-overlay")).toHaveAttribute("aria-hidden", "true");
  });

  it("the first visit adds the download step and its note", () => {
    render(<ScanPanel photo={PHOTO} slow={true} summary={null} />);
    act(() => scan().stage("loading-model", performance.now()));
    advance(STEP_MIN_MS.prepare + 20);
    expect(screen.getByRole("status")).toHaveTextContent("Loading the analysis tool…");
    expect(screen.getByRole("status")).toHaveTextContent("A one-time download of about 8 MB.");
    expect(screen.getByRole("status")).toHaveTextContent("This is taking a while.");
    expect(steps()).toHaveLength(6);
  });

  it("plays each step for its minimum, then reports it has played", () => {
    render(<ScanPanel photo={PHOTO} slow={false} summary={SUMMARY} />);
    workerDone();
    advance(STEP_MIN_MS.prepare + 20);
    expect(screen.getByRole("status")).toHaveTextContent("Finding your face…");
    expect(screen.getByTestId("scan-log")).toHaveTextContent("1 face · 3 points placed");
    expect(scan().played).toBe(false);
    advance(total);
    expect(scan().played).toBe(true);
    expect(steps().every((s) => s === "done")).toBe(true);
    // The readings, from real numbers.
    const log = screen.getByTestId("scan-log");
    expect(log).toHaveTextContent("Head turn +4° · tilt −3°");
    expect(log).toHaveTextContent("Forehead · 2100 skin pixels kept");
    expect(log).toHaveTextContent("Skin colour · L* 62.0 · a* 13.0 · b* 19.0");
    expect(log).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("scan-swatches")).toHaveTextContent("Right cheek");
    const reading = photoReading(SUMMARY);
    expect(screen.getByTestId("undertone-dial")).toHaveAttribute(
      "data-score",
      reading.score.toFixed(3),
    );
    expect(
      screen.getByText(`Photo confidence ${reading.confidencePercent}%.`, { exact: false }),
    ).toBeInTheDocument();
  });

  it("holds the first scan of a visit for the full sequence, later ones for the short one", () => {
    useScanStore.setState({ seen: false });
    render(<ScanPanel photo={PHOTO} slow={false} summary={SUMMARY} />);
    workerDone();
    advance(total + 100);
    expect(scan().played).toBe(false);
    advance(Object.values(STEP_MIN_MS_FIRST).reduce((a, b) => a + b, 0) - total);
    expect(scan().played).toBe(true);
    expect(scan().seen).toBe(true);
  });

  it("'Skip animation' finishes as soon as the result is in", () => {
    render(<ScanPanel photo={PHOTO} slow={false} summary={SUMMARY} />);
    workerDone();
    fireEvent.click(screen.getByRole("button", { name: "Skip animation" }));
    advance(20);
    expect(scan().played).toBe(true);
  });

  it("waits for the worker without animating meanwhile", () => {
    render(<ScanPanel photo={PHOTO} slow={false} summary={null} />);
    advance(10_000);
    expect(screen.getByRole("status")).toHaveTextContent("Preparing your photo…");
    expect(vi.getTimerCount()).toBe(0); // no idle loop
  });

  it("speaks Albanian", () => {
    useLocaleStore.setState({ locale: "sq" });
    render(<ScanPanel photo={PHOTO} slow={false} summary={null} />);
    expect(screen.getByRole("button", { name: "Anashkalo animacionin" })).toBeInTheDocument();
  });

  it("writes nothing to the console: no points, outlines or samples (privacy)", () => {
    const spies = (["log", "info", "warn", "error", "debug", "trace", "table", "dir"] as const).map(
      (m) => vi.spyOn(console, m).mockImplementation(() => {}),
    );
    const { unmount } = render(<ScanPanel photo={PHOTO} slow={false} summary={SUMMARY} />);
    workerDone();
    advance(total + 100);
    unmount();
    render(<ScanSummary summary={SUMMARY} readings={READINGS} />);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});

describe("ScanSummary", () => {
  it("shows the region colours and the photo reading; works without readings", () => {
    const { rerender } = render(<ScanSummary summary={SUMMARY} readings={READINGS} />);
    expect(screen.getByTestId("scan-swatches")).toBeInTheDocument();
    expect(screen.getByTestId("scan-factors")).toHaveTextContent("No white paper used");
    rerender(<ScanSummary summary={SUMMARY} readings={null} />);
    expect(screen.queryByTestId("scan-swatches")).toBeNull();
    expect(screen.getByTestId("scan-reading")).toBeInTheDocument();
  });

  it("a calibrated summary has no factors left", () => {
    const calibrated = {
      ...SUMMARY,
      evidence: { ...SUMMARY.evidence, calibrated: true, cheekChromatic: 0 },
    };
    render(<ScanSummary summary={calibrated} readings={READINGS} />);
    expect(screen.getByTestId("scan-factors")).toHaveTextContent("None: every check passed.");
  });
});
