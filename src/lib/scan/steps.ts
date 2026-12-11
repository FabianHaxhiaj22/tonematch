/**
 * Worker stages and the scan panel's visual steps (M7.5b). The worker reports stages; the panel
 * shows one step per stage, in the same order. Pure.
 */

/**
 * Where an analysis is, in order. `loading-model` is only reported when the WASM and model
 * aren't loaded yet in the worker (the first photo of a visit). Re-exported by the worker
 * protocol, which used to own this list.
 */
export const ANALYSIS_STAGES = [
  "preparing",
  "loading-model",
  "finding-face",
  "checking",
  "sampling",
  "reading",
] as const;
export type AnalysisStage = (typeof ANALYSIS_STAGES)[number];

/** The panel's steps, one per stage. */
export const SCAN_STEPS = ["prepare", "load", "face", "check", "sample", "read"] as const;
export type ScanStep = (typeof SCAN_STEPS)[number];

export const STEP_FOR_STAGE: Readonly<Record<AnalysisStage, ScanStep>> = {
  preparing: "prepare",
  "loading-model": "load",
  "finding-face": "face",
  checking: "check",
  sampling: "sample",
  reading: "read",
};
