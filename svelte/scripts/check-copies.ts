/**
 * Some helpers have no upstream file of their own, so each registry item that
 * needs one carries a copy in its folder (e.g. `ui/fader/slider-press.ts`).
 * Every copy of the same file name under `src/lib/registry/ui/` whose header
 * says "keep the copies identical" must be byte for byte the same.
 *
 *   node scripts/check-copies.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const SVELTE_ROOT = join(import.meta.dirname, "..");
const UI_ROOT = join(SVELTE_ROOT, "src/lib/registry/ui");
const MARKER = /keep the copies identical/i;
/** The marker has to sit in the opening comment, not anywhere in the file. */
const HEADER_LENGTH = 2000;

const copies = new Map<string, { path: string; content: string }[]>();
for (const item of readdirSync(UI_ROOT, { withFileTypes: true })) {
  if (!item.isDirectory()) {
    continue;
  }
  for (const file of readdirSync(join(UI_ROOT, item.name))) {
    const path = join(UI_ROOT, item.name, file);
    if (!file.includes(".")) {
      continue;
    }
    const content = readFileSync(path, "utf8");
    if (!MARKER.test(content.slice(0, HEADER_LENGTH))) {
      continue;
    }
    copies.set(file, [...(copies.get(file) ?? []), { content, path }]);
  }
}

const problems: string[] = [];
for (const [file, group] of copies) {
  const [first] = group;
  const differing = group.filter((copy) => copy.content !== first?.content);
  if (differing.length > 0) {
    problems.push(
      `${file} differs between copies:\n${group
        .map((copy) => `    ${relative(SVELTE_ROOT, copy.path)}`)
        .join("\n")}`
    );
  }
}

if (problems.length > 0) {
  console.error(
    `Shared copies are out of step. Edit one, then copy it over the others.\n  ${problems.join("\n  ")}`
  );
  process.exit(1);
}
console.log(
  `${[...copies.values()].reduce((sum, group) => sum + group.length, 0)} shared copies in step.`
);
