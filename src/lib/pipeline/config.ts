/**
 * The "How it works" pipeline (M7.5e, D-044): six steps from a selfie to the recommendations,
 * shown on /about (and reused by the landing story in M7.5f). Text is in the message files at
 * `pipeline.steps.<id>`; the numbers its "Under the hood" lines quote come from the analysis
 * config (see `pipelineValues`), so the page can never drift from the code.
 */

/** The steps, in order. */
export const PIPELINE_STEPS = ["photo", "points", "areas", "numbers", "reading", "picks"] as const;
export type PipelineStep = (typeof PIPELINE_STEPS)[number];

/** The step selected when the page opens (the first, so the story starts at the start). */
export const PIPELINE_START = 0;

/** How many metals the last step's picture shows (best first). */
export const PIPELINE_PICKS = 4;

/** How long the face points take to draw in when their step is chosen (motion allowed only). */
export const PIPELINE_MESH_MS = 1100;

/** How strongly the mesh shows once the areas are cut out (it fades back behind them). */
export const PIPELINE_MESH_FADED = 0.35;

/** The faint darkening behind the picture's caption, in the last three steps. */
export const PIPELINE_CAPTION_DIM = 0.15;

/**
 * Where each step lives in the code: shown as-is in "Under the hood" (never translated).
 * Paths are checked to exist by a unit test.
 */
export const PIPELINE_SOURCES: Readonly<Record<PipelineStep, string>> = {
  photo: "src/workers/landmarker.worker.ts",
  points: "src/workers/landmarker.worker.ts",
  areas: "src/lib/analysis/sampler.ts",
  numbers: "src/lib/color",
  reading: "src/lib/analysis",
  picks: "src/lib/recommend",
};
