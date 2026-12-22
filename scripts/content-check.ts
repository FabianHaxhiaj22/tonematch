/**
 * content:check — lists every unfinished-copy marker (white square brackets, U+27E6 … U+27E7)
 * under src/ (M6d, D-041): bios, photos, links and the contact address the owners still have to
 * fill in. Message files are reported by key, other files by line.
 *
 *   pnpm content:check            list them (exit 0)
 *   pnpm content:check --strict   list them and exit 1 if there are any (M9 release checklist:
 *                                 must be empty before v1.0.0, SPEC §14)
 *   --root=<dir>                  check another tree (used by the tests)
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { flattenMessages } from "../src/i18n/messages";
import {
  CONTENT_SCAN_DIRS,
  CONTENT_SCAN_EXTENSIONS,
  findPlaceholders,
  placeholderKeys,
} from "../src/lib/content";

const rootArg = process.argv.find((a) => a.startsWith("--root="))?.slice("--root=".length);
const ROOT = resolve(rootArg ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
const MESSAGES_DIR = ["src", "i18n", "messages"].join("/");

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return (CONTENT_SCAN_EXTENSIONS as readonly string[]).includes(extname(entry.name))
      ? [path]
      : [];
  });
}

const strict = process.argv.includes("--strict");
const lines: string[] = [];

for (const dir of CONTENT_SCAN_DIRS) {
  for (const file of walk(join(ROOT, dir)).sort()) {
    const rel = relative(ROOT, file).split(sep).join("/");
    const text = readFileSync(file, "utf8");
    if (rel.startsWith(`${MESSAGES_DIR}/`) && rel.endsWith(".json")) {
      const messages = flattenMessages(JSON.parse(text) as object);
      for (const key of placeholderKeys(messages)) {
        for (const p of findPlaceholders(messages[key]!)) lines.push(`${rel}  ${key}  ${p.text}`);
      }
    } else {
      for (const p of findPlaceholders(text)) {
        lines.push(`${rel}:${p.line}:${p.column}  ${p.text}`);
      }
    }
  }
}

if (lines.length === 0) {
  console.log("content:check: no placeholders left.");
} else {
  console.log(`content:check: ${lines.length} placeholder(s) to fill in:\n`);
  for (const line of lines) console.log(`  ${line}`);
  if (strict) {
    console.error("\nPlaceholders must be filled in before a release (SPEC §14, M9 checklist).");
    process.exitCode = 1;
  }
}
