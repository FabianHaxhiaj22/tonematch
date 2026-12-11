/**
 * The live scan panel on /analyze (M7.5b, D-043). Named, commented constants only (rule 8).
 * Visual timings are illustration pacing, not analysis thresholds.
 */
import type { ScanStep } from "./steps";

/**
 * How long each visual step lasts at least, in ms, so the mesh, regions and readings can be seen.
 * A step never ends before the worker reports the next stage, and never waits longer than its
 * minimum once it has. The sum is what the panel can add after a fast analysis at most: kept
 * under SCAN_MAX_HOLD_MS so the result is never held back noticeably (SPEC §2: < 3 s).
 * `load` has no minimum: it is a real download, shown only on a first visit.
 */
export const STEP_MIN_MS: Readonly<Record<ScanStep, number>> = {
  prepare: 250,
  load: 0,
  face: 700,
  check: 400,
  sample: 600,
  read: 500,
};

/** Upper bound for the sum of STEP_MIN_MS (tested): about 2.5 s, as approved in the plan. */
export const SCAN_MAX_HOLD_MS = 2_500;

/**
 * Sampled skin colours sent per region for the a*b* plot (evenly spaced over the kept pixels).
 * Enough to show the spread; few enough that they are only a sketch of the region.
 */
export const SAMPLES_PER_REGION = 24;

/**
 * a*b* plot window (CIELAB units). Skin sits roughly at a* 5–25, b* 5–30; points outside are
 * clamped to the edge so a stray value can't push the plot off its box.
 */
export const AB_PLOT_RANGE = { a: [-5, 35], b: [-5, 45] } as const;

/** Mesh lines drawn per alpha bucket while the mesh draws in (top to bottom). */
export const MESH_ALPHA_BUCKETS = 4;

/** Device-pixel ratio cap for the overlay canvas (60 fps target, DESIGN "Motion"). */
export const CANVAS_MAX_DPR = 2;

/** Decimal places shown in the log for L*, a*, b*. */
export const LOG_LAB_DECIMALS = 1;
