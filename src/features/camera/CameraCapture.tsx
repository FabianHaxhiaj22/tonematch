"use client";

import { useEffect, useRef, useState } from "react";
import { CameraIcon } from "@/components/icons";
import { BUTTON_OUTLINE, BUTTON_PRIMARY, BUTTON_TEXT } from "@/components/ui/buttons";
import { useT } from "@/i18n/useT";
import {
  CAPTURE_JPEG_QUALITY,
  INITIAL_HINT_STATE,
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
  type CameraProblem,
  type HintState,
} from "@/lib/camera";
import { getAnalyser } from "@/features/analyze/runAnalysis";
import { useFlowStore } from "@/store/flow";

type CameraState =
  | { name: "idle" }
  | { name: "starting" }
  | { name: "live"; mirror: boolean; nextId: string | null }
  | { name: "paused" }
  | { name: "error"; problem: CameraProblem };

/** File name for a captured frame (it never leaves the browser; the name only labels the File). */
const CAPTURE_FILE_NAME = "camera.jpg";

/**
 * "Take a photo" (M7, SPEC §3, D-042): the live front camera next to the upload. Nothing touches
 * the camera until the user presses the button (also the user gesture iOS Safari needs). The live
 * view is mirrored, with an oval face guide and a hint from a small, throttled check in the
 * worker. Capturing draws one frame at the analysis size, **stops every camera track at once**,
 * and hands the JPEG to the flow store, so it goes through the same analysis as an upload.
 * Tracks also stop when the component unmounts (leaving or hiding the page), when the tab is
 * hidden and on any error. Frames are never stored and never leave the device.
 */
export function CameraCapture() {
  const t = useT();
  const setPhoto = useFlowStore((s) => s.setPhoto);
  const [state, setState] = useState<CameraState>({ name: "idle" });
  const [hint, setHint] = useState<HintState>(INITIAL_HINT_STATE);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  /** Bumped on every start/stop, so a late getUserMedia result for an old request is dropped. */
  const requestRef = useRef(0);
  const viewRef = useRef<HTMLDivElement>(null);
  const live = state.name === "live";

  function stopTracks() {
    requestRef.current++;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  async function start(deviceId?: string) {
    stopTracks();
    if (!cameraSupported(typeof navigator === "undefined" ? undefined : navigator)) {
      setState({ name: "error", problem: "unsupported" });
      return;
    }
    const request = requestRef.current;
    setState({ name: "starting" });
    setHint(INITIAL_HINT_STATE);
    let stream: MediaStream;
    try {
      // Called straight from the click handler: iOS Safari only allows the camera from a gesture.
      stream = await navigator.mediaDevices.getUserMedia(cameraConstraints(deviceId));
    } catch (err) {
      if (request === requestRef.current) setState({ name: "error", problem: cameraProblem(err) });
      return;
    }
    if (request !== requestRef.current) {
      stream.getTracks().forEach((track) => track.stop()); // stopped or restarted meanwhile
      return;
    }
    streamRef.current = stream;
    const track = stream.getVideoTracks()[0];
    const settings = track?.getSettings() ?? {};
    track?.addEventListener("ended", () => {
      // Unplugged, or access revoked in the browser's settings.
      if (streamRef.current === stream) {
        stopTracks();
        setState({ name: "paused" });
      }
    });
    try {
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      const ids = devices
        .filter((d) => d.kind === "videoinput" && d.deviceId)
        .map((d) => d.deviceId);
      if (request !== requestRef.current) return;
      setState({
        name: "live",
        mirror: shouldMirror(settings.facingMode),
        nextId: nextCameraId(ids, settings.deviceId),
      });
    } catch (err) {
      if (request !== requestRef.current) return;
      stopTracks();
      setState({ name: "error", problem: cameraProblem(err) });
    }
  }

  async function capture() {
    const video = videoRef.current;
    if (!video || !live || video.videoWidth === 0) return;
    const size = captureSize(video.videoWidth, video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    canvas.getContext("2d")?.drawImage(video, 0, 0, size.width, size.height);
    stopTracks(); // the frame is drawn: the camera goes off now, before encoding
    const request = requestRef.current;
    setState({ name: "idle" });
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", CAPTURE_JPEG_QUALITY),
    );
    canvas.width = 0; // drop the canvas's copy of the frame
    canvas.height = 0;
    // Left the page while the frame was being encoded: throw it away.
    if (request !== requestRef.current) return;
    if (!blob) {
      setState({ name: "error", problem: "unknown" });
      return;
    }
    setPhoto(new File([blob], CAPTURE_FILE_NAME, { type: "image/jpeg" }));
  }

  // Stop on unmount (leaving /analyze, or Next hiding the route) and when the page goes away.
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden" && streamRef.current) {
        stopTracks();
        setState({ name: "paused" });
      }
    };
    const onPageHide = () => stopTracks();
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", onPageHide);
      stopTracks();
      setState({ name: "idle" }); // coming back shows the starting view, not an empty camera
    };
  }, []);

  // Live hints: one small frame at a time, paced by how long the last check took.
  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const canvas = document.createElement("canvas");
    const schedule = (ms: number) => {
      if (!cancelled) timer = setTimeout(() => void tick(), ms);
    };
    const tick = async () => {
      const video = videoRef.current;
      if (cancelled || !video || video.videoWidth === 0) return schedule(nextCheckDelay(0));
      const size = previewSize(video.videoWidth, video.videoHeight);
      canvas.width = size.width;
      canvas.height = size.height;
      canvas.getContext("2d")?.drawImage(video, 0, 0, size.width, size.height);
      const started = performance.now();
      try {
        const frame = await createImageBitmap(canvas);
        if (cancelled) return frame.close();
        const check = await getAnalyser().preview(frame);
        if (!cancelled) setHint((s) => nextHintState(s, hintFor(check)));
      } catch {
        // Hints are a help, not a requirement: the photo can be taken without them.
      }
      schedule(nextCheckDelay(performance.now() - started));
    };
    schedule(0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [live]);

  const showVideo = state.name === "starting" || state.name === "live";

  // The view opens below the button: bring all of it, the capture button included, on screen.
  useEffect(() => {
    if (showVideo) viewRef.current?.scrollIntoView?.({ block: "nearest", behavior: "instant" });
  }, [showVideo]);

  return (
    <section aria-labelledby="camera-title" className="border-t border-ink pt-5 pb-2">
      <h2 id="camera-title" className="font-display text-2xl">
        {t("camera.title")}
      </h2>

      {(state.name === "idle" || state.name === "error" || state.name === "paused") && (
        <>
          <p className="mt-2 text-muted">{t("camera.intro")}</p>
          {state.name === "error" && (
            <p role="alert" className="mt-4 border-l-2 border-accent pl-3 text-sm">
              {t(`camera.errors.${state.problem}`)}
            </p>
          )}
          {state.name === "paused" && (
            <p role="status" className="mt-4 border-l-2 border-accent pl-3 text-sm">
              {t("camera.paused")}
            </p>
          )}
          {!(state.name === "error" && state.problem === "unsupported") && (
            <button
              type="button"
              onClick={() => void start()}
              className={`${BUTTON_OUTLINE} mt-5 gap-2.5`}
            >
              <CameraIcon />
              {state.name === "idle" ? t("camera.start") : t("camera.retry")}
            </button>
          )}
        </>
      )}

      {/* Always rendered while starting, so the stream has an element to play in. */}
      <div ref={viewRef} hidden={!showVideo} data-testid="camera-view" className="mt-5 scroll-mb-2">
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[min(28rem,(100svh-14rem)*0.75)] overflow-hidden rounded-card bg-ink">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            aria-label={t("camera.videoLabel")}
            className="absolute inset-0 h-full w-full object-cover"
            style={state.name === "live" && state.mirror ? { transform: "scaleX(-1)" } : undefined}
          />
          {/* Oval face guide; everything outside it is dimmed. Decorative: the hint says it in words. */}
          <div
            aria-hidden="true"
            data-testid="face-oval"
            className="pointer-events-none absolute top-1/2 left-1/2 aspect-[3/4] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-accent shadow-[0_0_0_9999px_rgb(0_0_0/0.45)]"
          />
          {/* In the strip under the oval (19% of the frame), close to the face on any phone. White on
              the dimmed video, hence the night colours. */}
          <div className="tm-night absolute inset-x-0 bottom-0 grid h-[19%] place-items-center !bg-none">
            <button
              type="button"
              onClick={() => void capture()}
              disabled={!live}
              className={`${BUTTON_PRIMARY} gap-2.5 whitespace-nowrap`}
            >
              <CameraIcon />
              {t("camera.capture")}
            </button>
          </div>
        </div>
        <p
          aria-live="polite"
          data-testid="camera-hint"
          className="mx-auto mt-3 min-h-12 max-w-md text-center text-lg leading-snug"
        >
          {state.name === "starting"
            ? t("camera.starting")
            : hint.shown
              ? t(`camera.hints.${hint.shown}`)
              : t("camera.hintsLoading")}
        </p>
        <div className="mx-auto mt-2 flex max-w-md flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {state.name === "live" && state.nextId && (
            <button
              type="button"
              onClick={() => void start(state.nextId ?? undefined)}
              className={BUTTON_TEXT}
            >
              {t("camera.flip")}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              stopTracks();
              setState({ name: "idle" });
            }}
            className={BUTTON_TEXT}
          >
            {t("camera.close")}
          </button>
        </div>
      </div>
    </section>
  );
}
