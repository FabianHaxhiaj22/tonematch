/**
 * `pnpm content:check` (scripts/content-check.ts): against a small made-up tree it must list every
 * placeholder by message key or file line and fail with --strict; the real repo has none left.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const ROOT = process.cwd();
const TSX = join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");

function run(...args: string[]) {
  const r = spawnSync(process.execPath, [TSX, "scripts/content-check.ts", ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const fixture = mkdtempSync(join(tmpdir(), "content-check-"));
function put(path: string, text: string) {
  mkdirSync(dirname(join(fixture, path)), { recursive: true });
  writeFileSync(join(fixture, path), text);
}
for (const lang of ["en", "sq"]) {
  put(`src/i18n/messages/${lang}.json`, JSON.stringify({ a: { bio: "⟦bio⟧" }, b: "done" }));
}
put("src/config.ts", 'export const EMAIL = "⟦project email⟧";\n');

describe("content:check", () => {
  // One run of each, shared by the tests below (each spawn starts tsx, ~1 s).
  const plain = run(`--root=${fixture}`);
  const strict = run(`--root=${fixture}`, "--strict");
  const repo = run("--strict");
  afterAll(() => rmSync(fixture, { recursive: true, force: true }));

  it("lists message placeholders by key and others by file and line", () => {
    for (const lang of ["en", "sq"]) {
      expect(plain.out).toContain(`src/i18n/messages/${lang}.json  a.bio  ⟦bio⟧`);
    }
    expect(plain.out).toMatch(/src\/config\.ts:1:\d+ {2}⟦project email⟧/);
  });

  it("exits 0 by default and 1 with --strict while placeholders remain", () => {
    expect(plain.code).toBe(0);
    expect(plain.out).toContain("content:check: 3 placeholder(s) to fill in");
    expect(strict.code).toBe(1);
    expect(strict.err).toContain("must be filled in before a release");
  });

  it("finds none left in this repo", () => {
    expect(repo.out).toContain("content:check: no placeholders left.");
    expect(repo.code).toBe(0);
  });
}, 30_000);
