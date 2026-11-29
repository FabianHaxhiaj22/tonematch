import { describe, expect, it } from "vitest";
import { isFinalRevealState, nextRevealState, type RevealState } from "@/components/motion/inView";

describe("InViewReveal state machine", () => {
  it("a section visible on the first report never animates", () => {
    expect(nextRevealState("shown", true)).toBe("done");
  });

  it("a section outside the viewport waits hidden, then reveals when it enters", () => {
    let s: RevealState = "shown";
    s = nextRevealState(s, false);
    expect(s).toBe("waiting");
    s = nextRevealState(s, false);
    expect(s).toBe("waiting");
    s = nextRevealState(s, true);
    expect(s).toBe("revealing");
  });

  it("final states never change, whatever is reported", () => {
    for (const s of ["revealing", "done"] as const) {
      expect(nextRevealState(s, false)).toBe(s);
      expect(nextRevealState(s, true)).toBe(s);
      expect(isFinalRevealState(s)).toBe(true);
    }
    expect(isFinalRevealState("shown")).toBe(false);
    expect(isFinalRevealState("waiting")).toBe(false);
  });
});
