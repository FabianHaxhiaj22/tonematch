/**
 * `pnpm content:check` (scripts/content-check.ts) against the real repo: it must list the
 * placeholders M6d left for the owners, by message key or file line, and fail with --strict.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en.json";
import sq from "@/i18n/messages/sq.json";
import { flattenMessages } from "@/i18n/messages";
import { placeholderKeys } from "@/lib/content";

const ROOT = process.cwd();
const TSX = join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");

function run(...args: string[]) {
  const r = spawnSync(process.execPath, [TSX, "scripts/content-check.ts", ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

describe("content:check", () => {
  // One run of each, shared by the tests below (each spawn starts tsx, ~1 s).
  const plain = run();
  const strict = run("--strict");

  it("lists every placeholder in both message files by key", () => {
    const keys = placeholderKeys(flattenMessages(en));
    expect(keys.length).toBeGreaterThan(0);
    expect(placeholderKeys(flattenMessages(sq))).toEqual(keys);
    for (const key of keys) {
      expect(plain.out).toContain(`src/i18n/messages/en.json  ${key}  ⟦`);
      expect(plain.out).toContain(`src/i18n/messages/sq.json  ${key}  ⟦`);
    }
  });

  it("lists the contact address placeholder by file and line", () => {
    expect(plain.out).toMatch(/src\/features\/content\/config\.ts:\d+:\d+ {2}⟦project email⟧/);
  });

  it("never lists its own source (the brackets are built from code points there)", () => {
    expect(plain.out).not.toContain("src/lib/content/");
  });

  it("exits 0 by default and 1 with --strict while placeholders remain", () => {
    expect(plain.code).toBe(0);
    expect(plain.out).toMatch(/content:check: \d+ placeholder\(s\) to fill in/);
    expect(strict.code).toBe(1);
    expect(strict.err).toContain("must be filled in before a release");
  });
}, 30_000);
