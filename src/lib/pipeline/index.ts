/**
 * The "How it works" pipeline (M7.5e, D-044), pure: what the picture shows at each step and the
 * numbers the step texts quote. The illustration is the abstract mannequin (never a real face).
 */
import {
  LUMINANCE_TRIM_LOW,
  MAX_PITCH_DEG,
  MAX_YAW_DEG,
  MIN_VALID_PIXELS,
  OUTLIER_DELTA_E,
  OVERALL_MAX_UNCALIBRATED,
} from "@/lib/analysis/config";
import { LANDMARK_COUNT } from "@/lib/landing/config";
import {
  PIPELINE_CAPTION_DIM,
  PIPELINE_MESH_FADED,
  PIPELINE_STEPS,
  type PipelineStep,
} from "./config";

export * from "./config";

/** What the picture shows: mesh progress and strength, the three areas, a faint dim. */
export type PipelineStage = { mesh: number; meshAlpha: number; regions: number; dim: number };

/** The caption over the picture: none, the colour numbers, the reading, or the metals. */
export type PipelineCaption = "numbers" | "reading" | "picks" | null;

/**
 * The picture for a step. Each step adds to the one before: the photo alone, then the points,
 * then the areas (with the mesh faded behind them), then a caption over a faint dim.
 */
export function pipelineStage(step: PipelineStep): PipelineStage {
  const i = PIPELINE_STEPS.indexOf(step);
  return {
    mesh: i >= 1 ? 1 : 0,
    meshAlpha: i >= 2 ? PIPELINE_MESH_FADED : 1,
    regions: i >= 2 ? 1 : 0,
    dim: i >= 3 ? PIPELINE_CAPTION_DIM : 0,
  };
}

export function pipelineCaption(step: PipelineStep): PipelineCaption {
  return step === "numbers" || step === "reading" || step === "picks" ? step : null;
}

/** The numbers the step texts quote, from the config that owns each one. */
export function pipelineValues(): Record<string, number> {
  return {
    points: LANDMARK_COUNT,
    yaw: MAX_YAW_DEG,
    pitch: MAX_PITCH_DEG,
    trim: Math.round(LUMINANCE_TRIM_LOW * 100),
    deltaE: OUTLIER_DELTA_E,
    pixels: MIN_VALID_PIXELS,
    cap: Math.round(OVERALL_MAX_UNCALIBRATED * 100),
  };
}

/** The step after or before `i`, wrapping around (arrow keys on the step list). */
export function stepAt(i: number, delta: number): number {
  const n = PIPELINE_STEPS.length;
  return (((i + delta) % n) + n) % n;
}
