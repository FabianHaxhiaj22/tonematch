import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { CameraCapture } from "@/features/camera/CameraCapture";
import { setAnalyserForTests } from "@/features/analyze/runAnalysis";
import type { PreviewCheck } from "@/lib/camera";
import { useAnalysisStore } from "@/store/analysis";
import { useFlowStore } from "@/store/flow";
import { useLocaleStore } from "@/store/locale";
import { fakeAnalyser, type PreviewCall } from "../analyze/fakes";

/** A fake camera track: records stop() and its "ended" listener. */
function fakeTrack(settings: MediaTrackSettings = { facingMode: "user", deviceId: "front" }) {
  const listeners: Record<string, () => void> = {};
  const track = {
    readyState: "live" as MediaStreamTrackState,
    stop: vi.fn(() => {
      track.readyState = "ended";
    }),
    getSettings: () => settings,
    addEventListener: (type: string, fn: () => void) => {
      listeners[type] = fn;
    },
    end: () => listeners.ended?.(),
  };
  return track;
}
type FakeTrack = ReturnType<typeof fakeTrack>;
const fakeStream = (track: FakeTrack) =>
  ({ getTracks: () => [track], getVideoTracks: () => [track] }) as unknown as MediaStream;

let getUserMedia: ReturnType<typeof vi.fn>;
let enumerateDevices: ReturnType<typeof vi.fn>;
let tracks: FakeTrack[];
let previews: PreviewCall[];
let drawImage: ReturnType<typeof vi.fn>;
let play: Mock<() => Promise<void>>;

const READY: PreviewCheck = {
  faces: 1,
  issues: [],
  face: { box: { x: 0.3, y: 0.25, width: 0.4, height: 0.5 }, cheekLightnessDiff: 1 },
};
const NO_FACE: PreviewCheck = { faces: 0, issues: [], face: null };

const startButton = () => screen.getByRole("button", { name: "Take a photo" });
const captureButton = () => screen.getByRole("button", { name: "Take the photo" });
const hint = () => screen.getByTestId("camera-hint");
const flush = () => act(async () => {});

beforeEach(() => {
  tracks = [];
  getUserMedia = vi.fn(async (constraints: MediaStreamConstraints) => {
    const video = constraints.video as MediaTrackConstraints;
    const id = (video.deviceId as { exact?: string } | undefined)?.exact ?? "front";
    const track = fakeTrack({ facingMode: id === "back" ? "environment" : "user", deviceId: id });
    tracks.push(track);
    return fakeStream(track);
  });
  enumerateDevices = vi.fn(async () => [{ kind: "videoinput", deviceId: "front" }]);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia, enumerateDevices },
  });
  play = vi.fn(async () => {});
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(HTMLVideoElement.prototype, "videoWidth", "get").mockReturnValue(1920);
  vi.spyOn(HTMLVideoElement.prototype, "videoHeight", "get").mockReturnValue(1440);
  drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage,
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb, type) =>
    cb(new Blob(["jpeg"], { type })),
  );
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => ({ close: vi.fn() }) as unknown as ImageBitmap),
  );
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:camera");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const fake = fakeAnalyser();
  previews = fake.previews;
  setAnalyserForTests(fake.analyser);
  act(() => {
    useFlowStore.setState({ photo: null });
    useAnalysisStore.getState().reset();
    useLocaleStore.getState().setLocale("en");
  });
});

afterEach(() => {
  setAnalyserForTests(null);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function goLive() {
  render(<CameraCapture />);
  fireEvent.click(startButton());
  await flush();
}

describe("CameraCapture (M7, D-042)", () => {
  it("explains the camera and touches nothing until the button is pressed", () => {
    render(<CameraCapture />);
    expect(screen.getByRole("heading", { name: "Use your camera" })).toBeInTheDocument();
    expect(screen.getByText(/The video stays on this device/)).toBeInTheDocument();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("asks for the front camera only (no microphone), plays inline and muted, mirrored", async () => {
    await goLive();
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        audio: false,
        video: expect.objectContaining({ facingMode: "user" }),
      }),
    );
    const video = screen.getByLabelText("Live view from your camera") as HTMLVideoElement;
    expect(video).toHaveAttribute("playsinline");
    expect(video.muted).toBe(true);
    expect(play).toHaveBeenCalled();
    expect(video.style.transform).toBe("scaleX(-1)");
    expect(screen.getByTestId("face-oval")).toBeInTheDocument();
    expect(captureButton()).toBeEnabled();
    // One camera: no switch button.
    expect(screen.queryByRole("button", { name: "Switch camera" })).not.toBeInTheDocument();
  });

  it("capture: draws one frame at the analysis size, stops every track, hands a JPEG to the flow", async () => {
    await goLive();
    fireEvent.click(captureButton());
    await flush();
    expect(drawImage).toHaveBeenCalledWith(expect.any(HTMLVideoElement), 0, 0, 1600, 1200);
    expect(tracks[0]!.stop).toHaveBeenCalled();
    expect(tracks[0]!.readyState).toBe("ended");
    const photo = useFlowStore.getState().photo;
    expect(photo?.file.type).toBe("image/jpeg");
    expect(photo?.file.name).toBe("camera.jpg");
  });

  it("a failed encode reports an error instead of a photo (tracks already stopped)", async () => {
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementation((cb) => cb(null));
    await goLive();
    fireEvent.click(captureButton());
    await flush();
    expect(tracks[0]!.readyState).toBe("ended");
    expect(useFlowStore.getState().photo).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("The camera didn't start.");
  });

  it.each([
    ["NotAllowedError", "Camera access is blocked."],
    ["NotFoundError", "We couldn't find a camera on this device."],
    ["NotReadableError", "The camera is in use by another app or tab."],
    ["WeirdError", "The camera didn't start."],
  ])("%s: a friendly message and a retry", async (name, text) => {
    getUserMedia.mockRejectedValueOnce(new DOMException("x", name));
    await goLive();
    expect(screen.getByRole("alert")).toHaveTextContent(text);
    expect(screen.getByText(/Choose a photo instead|choose a photo instead/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try the camera again" }));
    await flush();
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(captureButton()).toBeEnabled();
  });

  it("no camera API (old browser or plain http): says so, without a retry", async () => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
    await goLive();
    expect(screen.getByRole("alert")).toHaveTextContent("This browser can't use the camera");
    expect(screen.queryByRole("button", { name: "Try the camera again" })).not.toBeInTheDocument();
  });

  it("play() failing stops the camera and reports it", async () => {
    play.mockRejectedValueOnce(new DOMException("x", "NotAllowedError"));
    await goLive();
    expect(tracks[0]!.readyState).toBe("ended");
    expect(screen.getByRole("alert")).toHaveTextContent("Camera access is blocked.");
  });

  it("unmount (leaving /analyze, or Next hiding the route) stops every track", async () => {
    const view = render(<CameraCapture />);
    fireEvent.click(startButton());
    await flush();
    view.unmount();
    expect(tracks[0]!.readyState).toBe("ended");
  });

  it("a hidden tab stops the camera; it can be turned on again", async () => {
    await goLive();
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(tracks[0]!.readyState).toBe("ended");
    expect(screen.getByRole("status")).toHaveTextContent("The camera turned off");
    fireEvent.click(screen.getByRole("button", { name: "Try the camera again" }));
    await flush();
    expect(tracks).toHaveLength(2);
  });

  it("pagehide stops the camera", async () => {
    await goLive();
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(tracks[0]!.readyState).toBe("ended");
  });

  it("a track that ends on its own (unplugged, access revoked) pauses the view", async () => {
    await goLive();
    act(() => tracks[0]!.end());
    expect(screen.getByRole("status")).toHaveTextContent("The camera turned off");
  });

  it("'Close the camera' stops it and goes back to the button", async () => {
    await goLive();
    fireEvent.click(screen.getByRole("button", { name: "Close the camera" }));
    expect(tracks[0]!.readyState).toBe("ended");
    expect(startButton()).toBeInTheDocument();
  });

  it("a camera that arrives after 'Close' is stopped straight away", async () => {
    let resolve!: (s: MediaStream) => void;
    getUserMedia.mockImplementationOnce(() => new Promise((r) => (resolve = r)));
    render(<CameraCapture />);
    fireEvent.click(startButton());
    fireEvent.click(screen.getByRole("button", { name: "Close the camera" }));
    const late = fakeTrack();
    resolve(fakeStream(late));
    await flush();
    expect(late.stop).toHaveBeenCalled();
  });

  it("switches between cameras when there are two; the back camera isn't mirrored", async () => {
    enumerateDevices.mockResolvedValue([
      { kind: "videoinput", deviceId: "front" },
      { kind: "audioinput", deviceId: "mic" },
      { kind: "videoinput", deviceId: "back" },
    ]);
    await goLive();
    fireEvent.click(screen.getByRole("button", { name: "Switch camera" }));
    await flush();
    expect(tracks[0]!.readyState).toBe("ended");
    expect(getUserMedia).toHaveBeenLastCalledWith(
      expect.objectContaining({ video: expect.objectContaining({ deviceId: { exact: "back" } }) }),
    );
    const video = screen.getByLabelText("Live view from your camera") as HTMLVideoElement;
    expect(video.style.transform).toBe("");
  });

  it("live hints: one small frame at a time, steadied, paced", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await goLive();
    expect(hint()).toHaveTextContent("Getting the live tips ready");
    await act(async () => vi.advanceTimersByTime(0));
    expect(previews).toHaveLength(1);
    expect(drawImage).toHaveBeenLastCalledWith(expect.any(HTMLVideoElement), 0, 0, 320, 240);
    await act(async () => previews[0]!.resolve(NO_FACE));
    expect(hint()).toHaveTextContent("Fit your face inside the oval.");

    // The next check waits; one "ready" isn't enough to replace the hint, two are.
    await act(async () => vi.advanceTimersByTime(800));
    expect(previews).toHaveLength(2);
    await act(async () => previews[1]!.resolve(READY));
    expect(hint()).toHaveTextContent("Fit your face inside the oval.");
    await act(async () => vi.advanceTimersByTime(800));
    await act(async () => previews[2]!.resolve(READY));
    expect(hint()).toHaveTextContent("Looks good. Take the photo when you're ready.");
  });

  it("a failed hint check is ignored and the checks go on", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await goLive();
    await act(async () => vi.advanceTimersByTime(0));
    await act(async () => previews[0]!.reject(new Error("model")));
    expect(hint()).toHaveTextContent("Getting the live tips ready");
    await act(async () => vi.advanceTimersByTime(3_000));
    expect(previews.length).toBeGreaterThanOrEqual(2);
  });

  it("speaks Albanian", async () => {
    act(() => useLocaleStore.getState().setLocale("sq"));
    render(<CameraCapture />);
    expect(screen.getByRole("heading", { name: "Përdor kamerën" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bëj një foto" })).toBeInTheDocument();
  });
});
