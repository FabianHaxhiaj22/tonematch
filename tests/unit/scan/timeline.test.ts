import { describe, expect, it } from "vitest";
import {
  ANALYSIS_STAGES,
  SCAN_FIRST_MS,
  SCAN_REPEAT_MS,
  SCAN_STEPS,
  STEP_FOR_STAGE,
  STEP_MIN_MS,
  STEP_MIN_MS_FIRST,
  scanTimeline,
  type StepEvent,
} from "@/lib/scan";

const MIN = { prepare: 100, load: 0, face: 300, check: 200, sample: 200, read: 200 } as const;
const states = (t: ReturnType<typeof scanTimeline>) =>
  Object.fromEntries(t.steps.map((s) => [s.step, s.state]));

/** A fast analysis: every stage within 50 ms, no model download. */
const FAST: StepEvent[] = [
  { step: "prepare", at: 0 },
  { step: "face", at: 10 },
  { step: "check", at: 20 },
  { step: "sample", at: 30 },
  { step: "read", at: 40 },
];

describe("worker stages and visual steps", () => {
  it("every stage has its own step, in the same order", () => {
    const steps = ANALYSIS_STAGES.map((s) => STEP_FOR_STAGE[s]);
    expect(steps).toEqual([...SCAN_STEPS]);
  });

  it("the first scan holds 7.4 s in all, later ones 3 s, and a download is never held", () => {
    const sum = (table: Record<string, number>) => Object.values(table).reduce((a, b) => a + b, 0);
    expect(sum(STEP_MIN_MS_FIRST)).toBe(SCAN_FIRST_MS);
    expect(sum(STEP_MIN_MS)).toBe(SCAN_REPEAT_MS);
    expect([SCAN_FIRST_MS, SCAN_REPEAT_MS]).toEqual([7400, 3000]);
    expect(STEP_MIN_MS.load).toBe(0);
    expect(STEP_MIN_MS_FIRST.load).toBe(0);
  });
});

describe("scanTimeline", () => {
  it("before any news: nothing active, nothing complete; load is not listed", () => {
    const t = scanTimeline({ events: [], doneAt: null, skipped: false, now: 0, minMs: MIN });
    expect(t.active).toBeNull();
    expect(t.complete).toBe(false);
    expect(t.steps.map((s) => s.step)).not.toContain("load");
    expect(t.steps.every((s) => s.state === "pending")).toBe(true);
  });

  it("each step lasts at least its minimum, even when the worker is faster", () => {
    const at = (now: number) =>
      scanTimeline({ events: FAST, doneAt: 50, skipped: false, now, minMs: MIN });
    expect(at(50).active).toBe("prepare");
    expect(at(50).steps[0]!.progress).toBeCloseTo(0.5);
    expect(at(150).active).toBe("face"); // prepare ended at 100
    expect(at(150).steps.find((s) => s.step === "face")!.progress).toBeCloseTo(50 / 300);
    expect(at(450).active).toBe("check"); // face ended at 400
    expect(states(at(450))).toMatchObject({ prepare: "done", face: "done", check: "active" });
    expect(at(999).active).toBe("read");
    // 100 + 300 + 200 + 200 + 200 = 1000 ms after the start.
    expect(at(1000).complete).toBe(true);
    expect(at(1000).steps.every((s) => s.state === "done")).toBe(true);
  });

  it("never holds the result back by more than the sum of the minimums", () => {
    const total = Object.values(STEP_MIN_MS).reduce((a, b) => a + b, 0);
    const t = scanTimeline({ events: FAST, doneAt: 50, skipped: false, now: total });
    expect(t.complete).toBe(true);
  });

  it("waits for the worker: a step stays active at full progress until the next stage", () => {
    const events: StepEvent[] = [
      { step: "prepare", at: 0 },
      { step: "load", at: 50 },
    ];
    const t = scanTimeline({ events, doneAt: null, skipped: false, now: 5_000, minMs: MIN });
    expect(t.active).toBe("load");
    expect(t.steps.map((s) => s.step)).toContain("load");
    expect(t.steps.find((s) => s.step === "load")!.progress).toBe(1);
    // Only the worker can move it on: the caller may stop animating.
    expect(t.nextChangeIn).toBeNull();
  });

  it("reports how long until the drawing changes on its own", () => {
    const t = scanTimeline({ events: FAST, doneAt: null, skipped: false, now: 30, minMs: MIN });
    expect(t.active).toBe("prepare");
    expect(t.nextChangeIn).toBe(70);
  });

  it("a slow worker sets the pace: a step ends when the next stage arrives", () => {
    const events: StepEvent[] = [
      { step: "prepare", at: 0 },
      { step: "face", at: 2_000 },
    ];
    const t = scanTimeline({ events, doneAt: null, skipped: false, now: 1_500, minMs: MIN });
    expect(t.active).toBe("prepare");
    const later = scanTimeline({ events, doneAt: null, skipped: false, now: 2_100, minMs: MIN });
    expect(later.active).toBe("face");
  });

  it("Skip drops the minimums: complete as soon as the result is in", () => {
    const t = scanTimeline({ events: FAST, doneAt: 50, skipped: true, now: 50, minMs: MIN });
    expect(t.complete).toBe(true);
    const running = scanTimeline({
      events: FAST,
      doneAt: null,
      skipped: true,
      now: 45,
      minMs: MIN,
    });
    expect(running.complete).toBe(false);
    expect(running.active).toBe("read");
  });

  it("uses the first report of a step and ignores repeats", () => {
    const events: StepEvent[] = [...FAST, { step: "face", at: 900 }];
    const t = scanTimeline({ events, doneAt: 50, skipped: false, now: 150, minMs: MIN });
    expect(t.active).toBe("face");
  });

  it("uses the configured minimums by default", () => {
    const t = scanTimeline({ events: FAST, doneAt: 50, skipped: false, now: 0 });
    expect(t.nextChangeIn).toBe(STEP_MIN_MS.prepare);
  });
});
