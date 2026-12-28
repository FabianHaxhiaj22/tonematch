/**
 * The live scan panel on /analyze (M7.5b, D-043). Named, commented constants only (rule 8).
 * Visual timings are illustration pacing, not analysis thresholds.
 */
import type { ScanStep } from "./steps";

/**
 * How long each visual step lasts at least, in ms, so the mesh, regions and readings can be seen.
 * A step never ends before the worker reports the next stage, and never waits longer than its
 * minimum once it has. The first scan of a visit is a full sequence; later ones, and everyone
 * with reduced motion, get the short one (D-052). "Skip animation" is always there.
 * `load` has no minimum: it is a real download, shown only on a first visit.
 */
export const STEP_MIN_MS_FIRST: Readonly<Record<ScanStep, number>> = {
  prepare: 700,
  load: 0,
  face: 2300,
  check: 1100,
  sample: 2000,
  read: 1300,
};
export const STEP_MIN_MS: Readonly<Record<ScanStep, number>> = {
  prepare: 250,
  load: 0,
  face: 1000,
  check: 400,
  sample: 800,
  read: 550,
};

/** The sums of the two tables above (tested). */
export const SCAN_FIRST_MS = 7_400;
export const SCAN_REPEAT_MS = 3_000;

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

/** Room between a region's name and the face, or another name, in px. */
export const TAG_GAP_PX = 6;
/** Least room between a region's name and the edge of the screen, in px. */
export const TAG_SCREEN_MARGIN_PX = 8;
