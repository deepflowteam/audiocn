/**
 * Copies upstream's framework-free modules into the Svelte registry.
 *
 * `lib/audio/*.ts` and `lib/electric.ts` hold no React code, so the Svelte
 * port ships them byte for byte, with only the import specifiers rewritten
 * for the registry layout. Edit them upstream (or in the root `lib/`), never
 * in `src/lib/registry/lib/`.
 *
 *   node scripts/sync-core.ts          write the copies
 *   node scripts/sync-core.ts --check  fail when a copy is missing, stale or orphaned
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative } from "node:path";

const SVELTE_ROOT = join(import.meta.dirname, "..");
const REPO_ROOT = join(SVELTE_ROOT, "..");
const TARGET_ROOT = join(SVELTE_ROOT, "src/lib/registry/lib");

/** Upstream modules that import React-side code, mapped to their Svelte counterparts. */
const IMPORT_REWRITES: Record<string, string> = {
  "@/hooks/use-audio-context":
    "$lib/registry/hooks/use-audio-context.svelte.js",
};

const IMPORT_PATTERN = /(from\s+|import\s*\(\s*)"(@\/[^"]+)"/g;

const HOOKS_ROOT = join(SVELTE_ROOT, "src/lib/registry/hooks");

interface CopyJob {
  source: string;
  target: string;
  /**
   * For a React hook file that is mostly framework-free: copy only what comes
   * before this declaration (and its doc comment), without the React import.
   * The Svelte hook that wraps it is written by hand next to the copy.
   */
  cutBefore?: string;
}

/** React hook files whose framework-free head is synced into `<name>.core.ts`. */
const HOOK_HEADS: Record<string, string> = {
  "use-demo-signal": "export const useDemoSignal",
};

const listJobs = (): CopyJob[] => {
  const audioDir = join(REPO_ROOT, "lib/audio");
  const jobs: CopyJob[] = readdirSync(audioDir)
    .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
    .toSorted()
    .map((name) => ({
      source: join(audioDir, name),
      target: join(TARGET_ROOT, "audio", name),
    }));
  jobs.push({
    source: join(REPO_ROOT, "lib/electric.ts"),
    target: join(TARGET_ROOT, "electric.ts"),
  });
  for (const [name, cutBefore] of Object.entries(HOOK_HEADS)) {
    jobs.push({
      cutBefore,
      source: join(REPO_ROOT, `hooks/${name}.ts`),
      target: join(HOOKS_ROOT, `${name}.core.ts`),
    });
  }
  return jobs;
};

const rewriteSpecifier = (specifier: string, job: CopyJob): string => {
  const mapped = IMPORT_REWRITES[specifier];
  if (mapped) {
    return mapped;
  }
  if (specifier.startsWith("@/lib/audio/")) {
    const module = specifier.slice("@/lib/audio/".length);
    if (dirname(job.target) === join(TARGET_ROOT, "audio")) {
      return `./${module}.js`;
    }
    if (dirname(job.target) === TARGET_ROOT) {
      return `./audio/${module}.js`;
    }
    return `$lib/registry/lib/audio/${module}.js`;
  }
  throw new Error(
    `${relative(REPO_ROOT, job.source)} imports ${specifier}, which has no Svelte counterpart. ` +
      "Port it, then add it to IMPORT_REWRITES in svelte/scripts/sync-core.ts."
  );
};

const REACT_IMPORT = /^import[^;]*from "react";\n/gm;
const USE_CLIENT = /^"use client";\n\n?/;
const TRAILING_DOC = /\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*$/;

/** The part of a hook file before `marker`, without React or its doc comment. */
const headOf = (source: string, marker: string, origin: string): string => {
  const index = source.indexOf(marker);
  if (index === -1) {
    throw new Error(
      `${origin} no longer declares \`${marker}\`. Update HOOK_HEADS in svelte/scripts/sync-core.ts.`
    );
  }
  const head = source
    .slice(0, index)
    .replace(TRAILING_DOC, "")
    .replace(USE_CLIENT, "")
    .replaceAll(REACT_IMPORT, "")
    .replace(/^\n+/, "")
    .trimEnd();
  if (/from "react"/.test(head)) {
    throw new Error(`${origin} still uses React before \`${marker}\`.`);
  }
  return `${head}\n`;
};

const transform = (job: CopyJob): string => {
  const origin = relative(REPO_ROOT, job.source);
  const raw = readFileSync(job.source, "utf-8");
  const source = job.cutBefore ? headOf(raw, job.cutBefore, origin) : raw;
  const body = source.replaceAll(
    IMPORT_PATTERN,
    (_match, prefix: string, specifier: string) =>
      `${prefix}"${rewriteSpecifier(specifier, job)}"`
  );
  return `// Synced from ${origin} by svelte/scripts/sync-core.ts. Edit the original.\n${body}`;
};

const listExisting = (): string[] => {
  const found: string[] = [];
  const walk = (dir: string) => {
    if (!existsSync(dir)) {
      return;
    }
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(path);
      } else if (entry.name.endsWith(".ts")) {
        found.push(path);
      }
    }
  };
  walk(TARGET_ROOT);
  return found;
};

const main = () => {
  const check = process.argv.includes("--check");
  const jobs = listJobs();
  const expected = new Set(jobs.map((job) => job.target));
  const problems: string[] = [];

  for (const job of jobs) {
    const next = transform(job);
    const current = existsSync(job.target)
      ? readFileSync(job.target, "utf-8")
      : null;
    if (current === next) {
      continue;
    }
    if (check) {
      problems.push(
        `${current === null ? "missing" : "stale"}: ${relative(SVELTE_ROOT, job.target)}`
      );
    } else {
      mkdirSync(dirname(job.target), { recursive: true });
      writeFileSync(job.target, next);
      console.log(`synced ${relative(SVELTE_ROOT, job.target)}`);
    }
  }

  for (const path of listExisting()) {
    if (expected.has(path)) {
      continue;
    }
    if (check) {
      problems.push(`orphaned: ${relative(SVELTE_ROOT, path)}`);
    } else {
      rmSync(path);
      console.log(
        `removed ${relative(SVELTE_ROOT, path)} (${basename(path)} is gone upstream)`
      );
    }
  }

  if (problems.length > 0) {
    console.error(
      `The synced core is out of date. Run \`pnpm sync:core\`.\n${problems.map((line) => `  ${line}`).join("\n")}`
    );
    process.exit(1);
  }
};

main();
