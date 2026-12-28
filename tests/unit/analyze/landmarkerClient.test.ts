import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LandmarkerClient } from "@/features/analyze/landmarkerClient";

/** Stands in for the browser's Worker: records what happens to it, and errors when told to. */
class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  terminated = false;
  sent: { id: number }[] = [];
  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(msg: { id: number }) {
    this.sent.push(msg);
  }
  terminate() {
    this.terminated = true;
  }
  fail(message: string) {
    this.onerror?.({ message } as ErrorEvent);
  }
}

const photo = new Blob(["x"], { type: "image/jpeg" });

beforeEach(() => {
  FakeWorker.all = [];
  vi.stubGlobal("Worker", FakeWorker);
});
afterEach(() => vi.unstubAllGlobals());

describe("LandmarkerClient worker errors", () => {
  it("ignores a late error from a worker it has already stopped (Try again)", async () => {
    const client = new LandmarkerClient();
    const first = client.analyse(photo);
    client.dispose();
    await expect(first).rejects.toMatchObject({ code: "disposed" });

    const second = client.analyse(photo);
    const [old, current] = FakeWorker.all;
    old!.fail("script failed to load");

    expect(current!.terminated).toBe(false);
    const { id } = current!.sent[0]!;
    current!.onmessage?.({
      data: { type: "analysis", id, analysis: "done", width: 1, height: 2, readings: null },
    } as MessageEvent);
    await expect(second).resolves.toMatchObject({ analysis: "done" });
  });

  it("fails the request when its own worker crashes, and starts a fresh one next time", async () => {
    const client = new LandmarkerClient();
    const crashed = client.analyse(photo);
    FakeWorker.all[0]!.fail("boom");
    await expect(crashed).rejects.toMatchObject({ code: "worker" });
    expect(FakeWorker.all[0]!.terminated).toBe(true);

    const next = client.analyse(photo);
    expect(FakeWorker.all).toHaveLength(2);
    client.dispose();
    await expect(next).rejects.toMatchObject({ code: "disposed" });
  });
});
