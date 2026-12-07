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
   * before this declaration (and its doc comment), without the React import
   * and without imports only the hook used. The Svelte hook that wraps it is
   * written by hand next to the copy.
   */
  cutBefore?: string;
  /** Module-private values of the head that the Svelte hook needs, exported. */
  expose?: string[];
}

interface HookHead {
  /** The declaration the head stops before. */
  cutBefore: string;
  /** Module-private values the Svelte hook needs, exported at the end. */
  expose?: string[];
}

/**
 * React hook files whose framework-free head is synced into `<name>.core.ts`.
 * Upstream imports of these hooks (`@/hooks/<name>`) resolve to the copies.
 */
const HOOK_HEADS: Record<string, string | HookHead> = {
  "use-audio-analyser": "export const useAudioAnalyser",
  "use-audio-devices": {
    cutBefore: "export const useAudioDevices",
    expose: [
      "hasMediaDevices",
      "listDevices",
      "queryMicrophonePermission",
      "toError",
    ],
  },
  "use-audio-player": {
    cutBefore: "const usePlaybackState",
    expose: ["bufferedEnd", "createElementStore", "safeDuration"],
  },
  "use-demo-signal": "export const useDemoSignal",
  "use-gain-node": {
    cutBefore: "export const useGainNode",
    expose: ["DEFAULT_TIME_CONSTANT", "disconnectFrom"],
  },
  "use-microphone": {
    cutBefore: "export const useMicrophone",
    expose: [
      "buildConstraints",
      "canOpenMicrophone",
      "statusForError",
      "stopStream",
    ],
  },
  "use-mixer": {
    cutBefore: "const initStore",
    expose: ["createState", "readPersisted", "writePersisted"],
  },
  "use-sound": { cutBefore: "const useSoundBuffer", expose: ["RAMP_SECONDS"] },
  "use-system-audio": {
    cutBefore: "export const useSystemAudio",
    expose: ["isDisplayMediaSupported", "stopStream"],
  },
  "use-waveform-data": {
    cutBefore: "export const useWaveformData",
    expose: ["IDLE", "LOADING", "UNSUPPORTED"],
  },
  "use-web-audio-mixer": {
    cutBefore: "const getServerSnapshot",
    expose: ["createMixerGraph", "idOf"],
  },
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
  // Docs only, not in the registry: the synthesised audio the examples play.
  jobs.push({
    source: join(REPO_ROOT, "lib/docs/demo-audio.ts"),
    target: join(SVELTE_ROOT, "src/lib/examples/_shared/demo-audio.ts"),
  });
  for (const [name, head] of Object.entries(HOOK_HEADS)) {
    const { cutBefore, expose } =
      typeof head === "string" ? { cutBefore: head, expose: undefined } : head;
    jobs.push({
      cutBefore,
      expose,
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
  if (specifier.startsWith("@/hooks/")) {
    const hook = specifier.slice("@/hooks/".length);
    if (hook in HOOK_HEADS) {
      return `$lib/registry/hooks/${hook}.core.js`;
    }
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
const NAMED_IMPORT = /^import\s+(type\s+)?\{([^}]*)\}\s*from\s*"([^"]+)";\n/gm;

/** The local name an import specifier (`a`, `type a`, `a as b`) binds. */
const localName = (specifier: string): string =>
  specifier
    .replace(/^type\s+/, "")
    .split(/\s+as\s+/)
    .at(-1) ?? "";

/**
 * Drops the named imports the head no longer uses, which only the cut-off
 * hook needed (other hooks, frame helpers). Untouched imports stay byte for
 * byte.
 */
const pruneImports = (head: string): string => {
  const code = head.replaceAll(NAMED_IMPORT, "");
  const isUsed = (name: string) =>
    new RegExp(`(?<![\\w$.])${name.replaceAll("$", "\\$")}(?![\\w$])`).test(
      code
    );
  return head.replaceAll(
    NAMED_IMPORT,
    (match, typeOnly: string | undefined, list: string, from: string) => {
      const specifiers = list
        .split(",")
        .map((specifier) => specifier.trim())
        .filter(Boolean);
      const kept = specifiers.filter((specifier) =>
        isUsed(localName(specifier))
      );
      if (kept.length === specifiers.length) {
        return match;
      }
      if (kept.length === 0) {
        return "";
      }
      return `import ${typeOnly ?? ""}{ ${kept.join(", ")} } from "${from}";\n`;
    }
  );
};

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
  // Dropped imports can leave an empty import group behind.
  const pruned = pruneImports(head)
    .replaceAll(/\n{3,}/g, "\n\n")
    .replace(/^\n+/, "");
  return `${pruned}\n`;
};

/** Exports the head's module-private values the Svelte hook needs. */
const exposeOf = (names: string[] | undefined): string =>
  names && names.length > 0
    ? `\n// Exposed to the Svelte hook by svelte/scripts/sync-core.ts.\nexport { ${names.join(", ")} };\n`
    : "";

const transform = (job: CopyJob): string => {
  const origin = relative(REPO_ROOT, job.source);
  const raw = readFileSync(job.source, "utf-8");
  const source = job.cutBefore
    ? `${headOf(raw, job.cutBefore, origin)}${exposeOf(job.expose)}`
    : raw;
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
