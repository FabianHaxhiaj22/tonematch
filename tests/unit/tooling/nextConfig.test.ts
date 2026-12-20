import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

describe("next.config", () => {
  // D-045: with the default ("security"), `next dev` re-adds an upgrade-reminders block to
  // AGENTS.md on every start, and that block ends up in commits. `false` makes it remove it.
  it("turns off the agent upgrade workflow", () => {
    expect(nextConfig.experimental?.agentUpgrade).toBe(false);
  });
});
