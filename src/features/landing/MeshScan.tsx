"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { useT } from "@/i18n/useT";
import {
  LANDMARK_COUNT,
  SCAN_DIM,
  SCAN_DURATION_MS,
  SCAN_IN_VIEW_THRESHOLD,
  SCAN_START_DELAY_MS,
  SCAN_SKIN,
} from "@/lib/landing/config";
import { toneHex, toneLab } from "@/lib/landing/tone";
import { syntheticFace } from "@/lib/mannequin";
import { ScanStage } from "./scan/ScanStage";

/**
 * The landing face card (M7.5, D-043): prototype A's story frame ("478 points map your face"),
 * kept exactly as it looks. An arched frame with the abstract mannequin; the gold mesh draws in
 * from the top behind a scan line while the counter runs to 478.
 *
 * Adapted to the app only where it had to be: the prototype tied the mesh to scrolling through a
 * story; here it plays once when the card is in view (at load on desktop, when scrolled to on
 * phones). Reduced motion: drawn finished at once. The server HTML holds the frame, the counter
 * at its total and the caption; the canvas only adds the picture, so nothing visible is hidden.
 */
export function MeshScan() {
  const t = useT();
  const reduced = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Written directly while the mesh draws (one text change per frame, no React render).
  const countEl = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const box = frame.current;
    if (!el || !box || !el.getContext || !el.getContext("2d")) return;
    const skin = toneHex(toneLab(SCAN_SKIN.depth, SCAN_SKIN.undertone));
    const stage = new ScanStage(el, syntheticFace(), skin);
    const setCount = (n: number) => {
      if (countEl.current) countEl.current.textContent = String(n);
    };
    const finish = () => {
      stage.set({ mesh: 1, scan: null, dim: SCAN_DIM });
      setCount(LANDMARK_COUNT);
    };
    if (reduced || typeof IntersectionObserver === "undefined") {
      finish();
      return () => stage.destroy();
    }

    let raf = 0;
    let timer = 0;
    const play = () => {
      let start = 0;
      const tick = (now: number) => {
        start ||= now;
        const p = Math.min(1, (now - start) / SCAN_DURATION_MS);
        stage.set({ mesh: p, scan: p < 1 ? p : null, dim: SCAN_DIM });
        setCount(Math.round(LANDMARK_COUNT * p));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    // Start state: the mannequin, no mesh yet, counter at 0 (drawn as the canvas appears).
    stage.set({ mesh: 0, scan: null, dim: SCAN_DIM });
    setCount(0);
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        timer = window.setTimeout(play, SCAN_START_DELAY_MS);
      },
      { threshold: SCAN_IN_VIEW_THRESHOLD },
    );
    observer.observe(box);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      stage.destroy();
    };
  }, [reduced]);

  return (
    <div className="w-full">
      <div
        ref={frame}
        data-testid="mesh-scan"
        className="relative mx-auto aspect-[3/4] w-full max-w-[520px] overflow-hidden rounded-t-full rounded-b-[24px] bg-sunken shadow-raised"
      >
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        <div
          aria-hidden="true"
          className="absolute inset-x-4 bottom-4 rounded-[14px] bg-[color-mix(in_srgb,var(--tm-surface)_90%,transparent)] px-4 py-3.5 backdrop-blur-[8px]"
        >
          <span
            ref={countEl}
            data-testid="mesh-count"
            className="font-display text-[2.5rem] leading-none tabular-nums"
          >
            {LANDMARK_COUNT}
          </span>{" "}
          <span className="text-muted">{t("landing.scan.points")}</span>
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-[520px]">
        <p className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-tight">
          {t("landing.scan.title", { count: LANDMARK_COUNT })}
        </p>
        <p className="mt-3 max-w-[30em] text-muted">{t("landing.scan.body")}</p>
      </div>
    </div>
  );
}
