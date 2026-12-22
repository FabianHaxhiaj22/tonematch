/**
 * The live scan panel's data on /analyze (M7.5b, D-043). Memory only, never storage.
 *
 * What it holds, all numbers: the landmark positions, mesh lines and region outlines from the
 * worker's `scan` message; the readings from the result (region colours and kept-pixel counts, a
 * few sampled colours per region, head angles, cast strength); and when each step was reached,
 * for the panel's timing.
 *
 * Lifetime: cleared together with the photo (`clearPhoto` in ./flow: the white-paper step used or
 * skipped, a photo that can't be used, another photo, Start again, leaving /analyze), and when a
 * failed load is retried. Nothing here ever goes to saved results, the share card, storage, the
 * console or the network.
 */
import { create } from "zustand";
import type { ScanGeometry } from "@/lib/scan/geometry";
import type { ScanReadings } from "@/lib/scan/readings";
import { STEP_FOR_STAGE, type AnalysisStage } from "@/lib/scan/steps";
import type { StepEvent } from "@/lib/scan/timeline";

type ScanState = {
  geometry: ScanGeometry | null;
  readings: ScanReadings | null;
  /** When the worker reached each step (performance.now() ms). */
  events: StepEvent[];
  /** When the result arrived; null while the worker is busy. */
  doneAt: number | null;
  /** "Skip animation" was pressed. */
  skipped: boolean;
  /** The panel has played to the end (or was skipped): /analyze may show what comes next. */
  played: boolean;
  /** A scan has played since the page loaded, so the next one is the short sequence. */
  seen: boolean;
  start: (at: number) => void;
  stage: (stage: AnalysisStage, at: number) => void;
  setGeometry: (geometry: ScanGeometry) => void;
  finish: (readings: ScanReadings | null, at: number) => void;
  skip: () => void;
  markPlayed: () => void;
  clear: () => void;
};

const EMPTY = {
  geometry: null,
  readings: null,
  events: [],
  doneAt: null,
  skipped: false,
  played: false,
} as const;

export const useScanStore = create<ScanState>()((set, get) => ({
  ...EMPTY,
  events: [],
  seen: false,
  start: (at) => set({ ...EMPTY, events: [{ step: "prepare", at }] }),
  stage: (stage, at) => {
    const step = STEP_FOR_STAGE[stage];
    if (get().events.some((e) => e.step === step)) return;
    set({ events: [...get().events, { step, at }] });
  },
  setGeometry: (geometry) => set({ geometry }),
  finish: (readings, at) => set({ readings, doneAt: at }),
  skip: () => set({ skipped: true }),
  markPlayed: () => {
    if (!get().played) set({ played: true, seen: true });
  },
  clear: () => set({ ...EMPTY, events: [] }),
}));

/** True when nothing from a scan is held (for tests and the privacy checks). */
export function scanIsEmpty(state: Pick<ScanState, "geometry" | "readings" | "events">): boolean {
  return state.geometry === null && state.readings === null && state.events.length === 0;
}
