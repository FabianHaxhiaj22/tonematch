/**
 * The scan panel's choreography (M7.5b): worker stages + time → which step shows and how far it
 * has drawn. Each step starts when the worker reaches its stage (or when the previous step ends,
 * if later) and lasts at least its minimum (STEP_MIN_MS); it ends when the worker has moved on
 * and the minimum is over. "Skip animation" drops the minimums. Pure: the caller passes `now`.
 */
import { STEP_MIN_MS } from "./config";
import { SCAN_STEPS, type ScanStep } from "./steps";

/** When the worker reached a step, in ms on any clock the caller also uses for `now`. */
export type StepEvent = { step: ScanStep; at: number };

export type StepState = "pending" | "active" | "done";

export type TimelineStep = {
  step: ScanStep;
  state: StepState;
  /** 0…1 through the step's minimum; 1 while waiting for the worker, and when done. */
  progress: number;
};

export type Timeline = {
  /** The steps to list, in order. `load` only appears once the worker reports it. */
  steps: TimelineStep[];
  active: ScanStep | null;
  /** Every reported step has played and the result has arrived. */
  complete: boolean;
  /**
   * Ms until the picture changes without new worker news (the active step still drawing), or
   * null when only the worker can move it on: the caller can stop animating meanwhile.
   */
  nextChangeIn: number | null;
};

export type TimelineInput = {
  events: readonly StepEvent[];
  /** When the result arrived; null while the worker is still busy. */
  doneAt: number | null;
  skipped: boolean;
  now: number;
  minMs?: Readonly<Record<ScanStep, number>>;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function scanTimeline({
  events,
  doneAt,
  skipped,
  now,
  minMs = STEP_MIN_MS,
}: TimelineInput): Timeline {
  const first = new Map<ScanStep, number>();
  for (const e of events) if (!first.has(e.step)) first.set(e.step, e.at);
  const reported = SCAN_STEPS.filter((s) => first.has(s));
  const states = new Map<ScanStep, TimelineStep>();
  let cursor = -Infinity;
  let active: ScanStep | null = null;
  let nextChangeIn: number | null = null;

  for (const [i, step] of reported.entries()) {
    const start = Math.max(first.get(step)!, cursor);
    const next = i + 1 < reported.length ? first.get(reported[i + 1]!)! : doneAt;
    const min = skipped ? 0 : minMs[step];
    const minEnd = start + min;
    const end = next === null ? Infinity : Math.max(minEnd, next);
    if (now < end) {
      active = step;
      const progress = min > 0 ? clamp01((now - start) / min) : 1;
      states.set(step, { step, state: "active", progress });
      nextChangeIn = minEnd > now ? minEnd - now : null;
      break;
    }
    states.set(step, { step, state: "done", progress: 1 });
    cursor = end;
  }

  const steps = SCAN_STEPS.filter((s) => s !== "load" || first.has("load")).map(
    (step) => states.get(step) ?? { step, state: "pending" as const, progress: 0 },
  );
  const complete = active === null && doneAt !== null && reported.length > 0;
  return { steps, active, complete, nextChangeIn };
}
