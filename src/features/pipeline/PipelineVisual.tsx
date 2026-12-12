"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef } from "react";
import { MetalSphere } from "@/components/brand/MetalSphere";
import { DURATION_S, EASE_OUT } from "@/components/motion/config";
import { tonePair } from "@/i18n/toneSentence";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { syntheticFace } from "@/lib/mannequin";
import {
  PIPELINE_MESH_MS,
  pipelineCaption,
  pipelineStage,
  type PipelineStep,
} from "@/lib/pipeline";
import type { PipelineSample } from "@/lib/pipeline/sample";
import { ScanStage } from "@/features/landing/scan/ScanStage";

/** Caption rise when it changes, in px (transform only). */
const CAPTION_RISE_PX = 8;
const LAB_DECIMALS = 1;

/**
 * The pipeline's picture (M7.5e, D-044): the abstract mannequin from the landing face card, with
 * the face points, the three sampled areas and a caption that builds up step by step. It is an
 * illustration (labelled so), never a real face. The canvas is decorative; the caption is text.
 * Choosing the points step draws the mesh in, unless motion is reduced.
 */
export function PipelineVisual({ step, sample }: { step: PipelineStep; sample: PipelineSample }) {
  const t = useT();
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ScanStage | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !el.getContext || !el.getContext("2d")) return;
    const s = new ScanStage(el, syntheticFace(), sample.hex);
    stage.current = s;
    return () => {
      s.destroy();
      stage.current = null;
    };
  }, [sample.hex]);

  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    const target = pipelineStage(step);
    if (reduced || step !== "points") {
      s.set({ ...target, scan: null });
      return;
    }
    let raf = 0;
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const p = Math.min(1, (now - start) / PIPELINE_MESH_MS);
      s.set({ ...target, mesh: p, scan: p < 1 ? p : null });
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    s.set({ ...target, mesh: 0, scan: 0 });
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // sample.hex: a new stage (new skin colour) is drawn at the current step too.
  }, [step, reduced, sample.hex]);

  const caption = pipelineCaption(step);
  const fixed = (v: number) => v.toFixed(LAB_DECIMALS);

  return (
    <figure
      data-testid="pipeline-visual"
      data-step={step}
      className="relative aspect-square w-full overflow-hidden rounded-card bg-sunken"
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <span className="absolute top-3 left-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs text-muted">
        {t("pipeline.illustration")}
      </span>
      {caption && (
        <m.figcaption
          key={caption}
          data-caption={caption}
          initial={reduced ? false : { opacity: 0, y: CAPTION_RISE_PX }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION_S.base, ease: EASE_OUT }}
          className="absolute inset-x-3 bottom-3 rounded-control bg-[rgb(23_19_15/0.85)] px-4 py-3 text-sm text-[#f3ece2]"
        >
          {caption === "numbers" && (
            <span className="flex flex-wrap items-center gap-x-2">
              <span
                aria-hidden="true"
                className="inline-block size-4 rounded-full ring-1 ring-white/40"
                style={{ backgroundColor: sample.hex }}
              />
              <span className="tabular-nums">
                L* {fixed(sample.lab.L)} · a* {fixed(sample.lab.a)} · b* {fixed(sample.lab.b)}
              </span>
            </span>
          )}
          {caption === "reading" &&
            t("pipeline.caption.reading", {
              tone: tonePair(t, sample.undertone, sample.depth),
              mst: sample.mstApprox,
            })}
          {caption === "picks" && (
            <>
              <span className="block text-xs tracking-[0.12em] uppercase opacity-80">
                {t("pipeline.caption.picks")}
              </span>
              <span className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                {sample.metals.map((metal) => (
                  <span key={metal.id} data-metal={metal.id} className="flex items-center gap-2">
                    <MetalSphere swatch={metal.swatch} size={22} />
                    {t(`metals.${metal.id}` as MessageKey)}
                  </span>
                ))}
              </span>
            </>
          )}
        </m.figcaption>
      )}
    </figure>
  );
}
