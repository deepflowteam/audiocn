/**
 * Writes svelte/registry.json, the shadcn-svelte registry of the Svelte port,
 * from upstream's React registry.json. `shadcn-svelte registry build` then
 * turns it into static/r/*.json.
 *
 * Names, titles, descriptions, CSS variables and audiocn dependencies come
 * from upstream, so the two registries list the same items. Each item's
 * Svelte files are found from its React files:
 *
 *   lib/<path>.ts                -> src/lib/registry/lib/<path>.ts
 *   hooks/<name>.ts(x)           -> src/lib/registry/hooks/<name>.svelte.ts (+ <name>.core.ts)
 *   components/ui/<name>.tsx     -> src/lib/registry/ui/<name>/*
 *   components/blocks/<name>/*   -> src/lib/registry/blocks/<name>/*
 *
 * npm dependencies and the stock shadcn-svelte components an item uses are
 * read from its imports. An item whose Svelte files are missing is not ported
 * yet: it is left out and listed.
 *
 *   node scripts/build-registry.ts           write registry.json
 *   node scripts/build-registry.ts --check   fail when registry.json is stale
 *   REGISTRY_URL=http://localhost:4318/r node scripts/build-registry.ts
 *     point dependencies at another host, to try an install locally
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";

const SVELTE_ROOT = join(import.meta.dirname, "..");
const REPO_ROOT = join(SVELTE_ROOT, "..");
const REGISTRY_DIR = join(SVELTE_ROOT, "src/lib/registry");
const OUTPUT = join(SVELTE_ROOT, "registry.json");

export const DEFAULT_REGISTRY_URL =
  "https://raw.githubusercontent.com/deepflowteam/audiocn/main/svelte/static/r";

/** Svelte files that belong to an item but do not follow the naming rules above. */
const EXTRA_FILES: Record<string, string[]> = {
  "use-audio-config": ["hooks/audio-config-provider.svelte"],
};

const TEST_FILE = /\.test\.ts$|__tests__/;
// `from` needs whitespace before the quote, so string literals such as
// `"from" | "to"` are not read as imports.
const IMPORT_SPECIFIER = /(?:\bfrom\s+|\bimport\s*\(?\s*)["']([^"']+)["']/g;
/** Imports every shadcn-svelte project already has. */
const BUILTIN_PACKAGES = new Set(["svelte", "$lib", "$app", "cn"]);
/**
 * Packages shadcn-svelte projects already carry. Listed without a range, so
 * installing an item never moves the project's own version.
 */
const UNPINNED_PACKAGES = new Set(["bits-ui", "tailwind-variants"]);

interface UpstreamFile {
  path: string;
  type: string;
}

interface UpstreamItem {
  name: string;
  type: string;
  title?: string;
  description?: string;
  registryDependencies?: string[];
  cssVars?: unknown;
  categories?: string[];
  files: UpstreamFile[];
}

interface RegistryFile {
  path: string;
  target: string;
  type: string;
}

interface RegistryItem {
  name: string;
  type: string;
  title?: string;
  description?: string;
  dependencies?: string[];
  registryDependencies?: string[];
  cssVars?: unknown;
  categories?: string[];
  files: RegistryFile[];
}

const listFiles = (dir: string): string[] => {
  if (!existsSync(dir)) {
    return [];
  }
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...listFiles(path));
    } else if (!TEST_FILE.test(path)) {
      found.push(path);
    }
  }
  return found.toSorted();
};

const fileType = (path: string): string => {
  const top = relative(REGISTRY_DIR, path).split("/")[0];
  switch (top) {
    case "hooks": {
      return "registry:hook";
    }
    case "lib": {
      return "registry:lib";
    }
    case "ui": {
      return "registry:ui";
    }
    default: {
      return "registry:component";
    }
  }
};

/** The Svelte files for one upstream file, or null when they are missing. */
const svelteFilesFor = (upstreamPath: string): string[] | null => {
  if (upstreamPath.startsWith("lib/")) {
    const path = join(REGISTRY_DIR, upstreamPath);
    return existsSync(path) ? [path] : null;
  }
  if (upstreamPath.startsWith("hooks/")) {
    const name = basename(upstreamPath, extname(upstreamPath));
    const hook = join(REGISTRY_DIR, "hooks", `${name}.svelte.ts`);
    if (!existsSync(hook)) {
      return null;
    }
    const core = join(REGISTRY_DIR, "hooks", `${name}.core.ts`);
    return existsSync(core) ? [hook, core] : [hook];
  }
  if (upstreamPath.startsWith("components/ui/")) {
    const name = basename(upstreamPath, extname(upstreamPath));
    const files = listFiles(join(REGISTRY_DIR, "ui", name));
    return files.length > 0 ? files : null;
  }
  if (upstreamPath.startsWith("components/blocks/")) {
    const name = upstreamPath.split("/")[2] ?? "";
    const files = listFiles(join(REGISTRY_DIR, "blocks", name));
    return files.length > 0 ? files : null;
  }
  throw new Error(`No Svelte mapping for upstream file ${upstreamPath}.`);
};

const packageName = (specifier: string): string | null => {
  if (specifier.startsWith(".") || specifier.startsWith("$")) {
    return null;
  }
  const parts = specifier.split("/");
  const name = specifier.startsWith("@")
    ? parts.slice(0, 2).join("/")
    : (parts[0] ?? "");
  return BUILTIN_PACKAGES.has(name) ? null : name;
};

/** Which registry item a `$lib/registry/...` import belongs to. */
const itemForImport = (
  specifier: string,
  ownerOf: Map<string, string>
): string | null => {
  if (!specifier.startsWith("$lib/registry/")) {
    return null;
  }
  const rest = specifier.slice("$lib/registry/".length);
  const [top, name] = rest.split("/");
  if (top === "ui" && name) {
    // An audiocn item, or a stock shadcn-svelte component.
    return ownerOf.get(`ui/${name}`) ?? name;
  }
  const file = rest.replace(/\.js$/, ".ts");
  for (const candidate of [file, rest]) {
    const owner = ownerOf.get(candidate);
    if (owner) {
      return owner;
    }
  }
  if (top === "lib" && rest.startsWith("lib/audio/")) {
    return ownerOf.get("lib/audio") ?? null;
  }
  throw new Error(`No registry item owns ${specifier}.`);
};

const main = () => {
  const check = process.argv.includes("--check");
  const baseUrl = (process.env.REGISTRY_URL ?? DEFAULT_REGISTRY_URL).replace(
    /\/$/,
    ""
  );
  const upstream = JSON.parse(
    readFileSync(join(REPO_ROOT, "registry.json"), "utf-8")
  ) as { name: string; homepage?: string; items: UpstreamItem[] };
  const { devDependencies } = JSON.parse(
    readFileSync(join(SVELTE_ROOT, "package.json"), "utf8")
  ) as {
    devDependencies: Record<string, string>;
  };

  // Which item owns each Svelte file (and each ui folder), for dependency lookups.
  const filesOf = new Map<string, string[]>();
  const ownerOf = new Map<string, string>();
  const missing: string[] = [];
  for (const item of upstream.items) {
    const files: string[] = [];
    let ported = true;
    for (const file of item.files) {
      const mapped = svelteFilesFor(file.path);
      if (mapped === null) {
        ported = false;
        break;
      }
      // A block lists several React files that all map to its one folder.
      files.push(...mapped.filter((path) => !files.includes(path)));
    }
    for (const extra of EXTRA_FILES[item.name] ?? []) {
      files.push(join(REGISTRY_DIR, extra));
    }
    if (!ported) {
      missing.push(item.name);
      continue;
    }
    filesOf.set(item.name, files);
    for (const file of files) {
      const path = relative(REGISTRY_DIR, file);
      ownerOf.set(path, item.name);
      const [top, folder] = path.split("/");
      if (top === "ui" && folder) {
        ownerOf.set(`ui/${folder}`, item.name);
      }
      if (top === "lib" && path.startsWith("lib/audio/")) {
        ownerOf.set("lib/audio", item.name);
      }
    }
  }

  const items: RegistryItem[] = [];
  for (const item of upstream.items) {
    const files = filesOf.get(item.name);
    if (!files) {
      continue;
    }
    const packages = new Set<string>();
    const needs = new Set<string>();
    for (const file of files) {
      const source = readFileSync(file, "utf-8");
      for (const [, specifier = ""] of source.matchAll(IMPORT_SPECIFIER)) {
        const pkg = packageName(specifier);
        if (pkg) {
          packages.add(pkg);
        }
        const needed = itemForImport(specifier, ownerOf);
        if (needed && needed !== item.name) {
          needs.add(needed);
        }
      }
    }
    for (const dependency of item.registryDependencies ?? []) {
      needs.add(dependency.replace(/^@audiocn\//, ""));
    }
    const registryDependencies = [...needs].toSorted().map((name) => {
      if (filesOf.has(name)) {
        return `${baseUrl}/${name}.json`;
      }
      if (upstream.items.some((other) => other.name === name)) {
        throw new Error(
          `${item.name} needs ${name}, which is not ported yet. Port ${name} first.`
        );
      }
      // A stock shadcn-svelte component, from the official registry.
      return name;
    });
    const dependencies = [...packages].toSorted().map((name) => {
      const range = devDependencies[name];
      if (!range) {
        throw new Error(
          `${item.name} imports ${name}, which svelte/package.json does not list.`
        );
      }
      return UNPINNED_PACKAGES.has(name) ? name : `${name}@${range}`;
    });

    items.push({
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      dependencies,
      registryDependencies,
      ...(item.cssVars ? { cssVars: item.cssVars } : {}),
      ...(item.categories ? { categories: item.categories } : {}),
      files: files.map((file) => ({
        path: relative(SVELTE_ROOT, file),
        // Keep sub-folders (lib/audio/*): the CLI otherwise flattens lib files.
        target: relative(
          join(REGISTRY_DIR, relative(REGISTRY_DIR, file).split("/")[0] ?? ""),
          file
        ),
        type: fileType(file),
      })),
    });
  }

  const registry = {
    $schema: "https://shadcn-svelte.com/schema/registry.json",
    homepage: "https://github.com/deepflowteam/audiocn/blob/main/SVELTE.md",
    items,
    name: upstream.name,
  };
  const next = `${JSON.stringify(registry, null, 2)}\n`;
  const current = existsSync(OUTPUT) ? readFileSync(OUTPUT, "utf-8") : null;

  if (check) {
    if (current !== next) {
      console.error(
        "svelte/registry.json is out of date. Run `pnpm registry:build` in svelte/."
      );
      process.exit(1);
    }
  } else if (current !== next) {
    writeFileSync(OUTPUT, next);
  }
  console.log(
    `${items.length}/${upstream.items.length} items ported.${
      missing.length > 0 ? ` Not ported yet: ${missing.join(", ")}.` : ""
    }`
  );
};

main();
