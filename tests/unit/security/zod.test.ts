import { describe, expect, it, vi } from "vitest";

describe("the app's Zod", () => {
  it("never tries to build a function from text, which the CSP forbids", async () => {
    const { z } = await import("@/lib/zod");
    const spy = vi.spyOn(globalThis, "Function");
    z.object({ a: z.string() }).parse({ a: "x" });
    expect(spy).not.toHaveBeenCalled();
    expect(z.config().jitless).toBe(true);
    spy.mockRestore();
  });
});
