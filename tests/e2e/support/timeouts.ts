/**
 * Shared e2e timeouts. Named constants only (SPEC §15 rule 8).
 */

/**
 * How long a test waits for a photo analysis to finish. Each test opens a new page, so its worker
 * loads the WASM and the ~8 MB model from scratch before detecting the face; with the tests
 * running in parallel on a slow machine that takes well over Playwright's 5 s default. Most runs
 * finish in a few seconds; this only bounds the slow ones.
 */
export const ANALYSIS_DONE_TIMEOUT_MS = 60_000;
