/**
 * Lists what changed upstream between two refs and where each change has to
 * be mirrored in the Svelte port. Prints Markdown, used in the body of the
 * upstream sync pull request.
 *
 *   node svelte/scripts/upstream-report.ts <base> <head>
 *   node svelte/scripts/upstream-report.ts main upstream/main
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";

const SVELTE_ROOT = join(import.meta.dirname, "..");
const REPO_ROOT = join(SVELTE_ROOT, "..");
const REGISTRY = "svelte/src/lib/registry";

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: REPO_ROOT, encoding: "utf8" }).trim();

interface Change {
  status: string;
  path: string;
}

type Section =
  | "synced"
  | "mirror"
  | "port"
  | "registry"
  | "theme"
  | "stock"
  | "docs"
  | "other";

interface Entry {
  change: Change;
  counterpart?: string;
  note?: string;
}

const readItems = (ref: string): string[] => {
  try {
    const json = git("show", `${ref}:registry.json`);
    return (JSON.parse(json) as { items: { name: string }[] }).items.map(
      (item) => item.name
    );
  } catch {
    return [];
  }
};

const exists = (path: string) => existsSync(join(REPO_ROOT, path));

/** Examples whose name starts with no item: the item whose docs page shows them. */
const EXAMPLE_ITEMS: Record<string, string> = {
  "frame-source-demo": "use-demo-signal",
};

/** The registry item an example belongs to: the longest item name it starts with. */
const itemForExample = (name: string, items: string[]) =>
  EXAMPLE_ITEMS[name] ??
  items
    .filter((item) => name === item || name.startsWith(`${item}-`))
    .toSorted((a, b) => b.length - a.length)[0];

const classify = (change: Change, items: Set<string>): [Section, Entry] => {
  const { path } = change;
  const name = basename(path, extname(path));

  if (path.startsWith("lib/audio/") || path === "lib/electric.ts") {
    if (path.endsWith(".test.ts")) {
      return ["other", { change, note: "upstream test of a synced module" }];
    }
    return [
      "synced",
      { change, counterpart: `${REGISTRY}/lib/${path.slice("lib/".length)}` },
    ];
  }

  if (path.startsWith("hooks/")) {
    const hookName = name.replace(/\.test$/, "");
    const counterpart = `${REGISTRY}/hooks/${hookName}.svelte.ts`;
    if (name.endsWith(".test")) {
      return ["mirror", { change, counterpart, note: "test" }];
    }
    const core = `${REGISTRY}/hooks/${hookName}.core.ts`;
    if (exists(core)) {
      return [
        "mirror",
        {
          change,
          counterpart,
          note: `head synced into \`${basename(core)}\`; mirror the hook part`,
        },
      ];
    }
    return exists(counterpart)
      ? ["mirror", { change, counterpart }]
      : ["port", { change, counterpart }];
  }

  if (path.startsWith("components/ui/")) {
    const componentName = name.replace(/\.test$/, "");
    if (!items.has(componentName) && !name.endsWith(".test")) {
      return [
        "stock",
        {
          change,
          note: "stock shadcn/ui; the port uses shadcn-svelte's own component",
        },
      ];
    }
    const counterpart = `${REGISTRY}/ui/${componentName}/`;
    if (name.endsWith(".test")) {
      return ["mirror", { change, counterpart, note: "test" }];
    }
    return exists(counterpart)
      ? ["mirror", { change, counterpart }]
      : ["port", { change, counterpart }];
  }

  if (path.startsWith("components/blocks/")) {
    const block = path.split("/")[2] ?? "";
    const counterpart = `${REGISTRY}/blocks/${block}/`;
    return exists(counterpart)
      ? ["mirror", { change, counterpart }]
      : ["port", { change, counterpart }];
  }

  if (path.startsWith("components/examples/")) {
    const item = itemForExample(name, [...items]);
    const counterpart = item
      ? `svelte/src/lib/examples/${item}/${name}.svelte`
      : undefined;
    if (counterpart && exists(counterpart)) {
      return ["mirror", { change, counterpart }];
    }
    return ["port", { change, counterpart, note: "example" }];
  }

  if (path.startsWith("lib/docs/use-demo-")) {
    const counterpart = `svelte/src/lib/examples/_shared/${name.replace(/\.test$/, "")}.svelte.ts`;
    return exists(counterpart)
      ? ["mirror", { change, counterpart, note: "playground helper" }]
      : ["port", { change, counterpart, note: "playground helper" }];
  }

  if (path === "registry.json") {
    return [
      "registry",
      {
        change,
        note: "new or renamed items, dependencies or CSS variables flow into `svelte/registry.json`",
      },
    ];
  }

  if (path === "app/globals.css") {
    return [
      "theme",
      { change, counterpart: "svelte/src/app.css", note: "theme tokens" },
    ];
  }

  if (path.startsWith("content/docs/")) {
    return ["docs", { change }];
  }

  return ["other", { change }];
};

const TITLES: Record<Section, string> = {
  docs: "Docs (no Svelte docs yet; check whether the API changed)",
  mirror: "Mirror in the Svelte port",
  other: "Upstream only (usually no action)",
  port: "No Svelte counterpart found (new, renamed or not ported yet)",
  registry: "Registry",
  stock: "Stock shadcn/ui components",
  synced: "Synced automatically (run `pnpm sync:core` in svelte/)",
  theme: "Shared theme",
};

const ORDER: Section[] = [
  "synced",
  "mirror",
  "port",
  "registry",
  "theme",
  "stock",
  "docs",
  "other",
];

const main = () => {
  const [base = "HEAD", head = "upstream/main"] = process.argv.slice(2);
  const mergeBase = git("merge-base", base, head);
  const diff = git("diff", "--name-status", "-M", mergeBase, head);
  const changes: Change[] = diff
    .split("\n")
    .filter(Boolean)
    .flatMap((line) => {
      const [status = "", ...paths] = line.split("\t");
      // A rename lists the old and the new path; report the new one.
      const path = paths.at(-1) ?? "";
      return path.startsWith("svelte/")
        ? []
        : [{ path, status: status[0] ?? "" }];
    });

  const items = new Set([...readItems(head), ...readItems(base)]);
  const sections = new Map<Section, Entry[]>();
  for (const change of changes) {
    const [section, entry] = classify(change, items);
    sections.set(section, [...(sections.get(section) ?? []), entry]);
  }

  const out: string[] = ["## Changed upstream files", ""];
  if (changes.length === 0) {
    out.push("None.");
  }
  for (const section of ORDER) {
    const entries = sections.get(section);
    if (!entries?.length) {
      continue;
    }
    out.push(`### ${TITLES[section]}`, "");
    for (const { change, counterpart, note } of entries) {
      const target = counterpart ? ` → \`${counterpart}\`` : "";
      const extra = note ? ` (${note})` : "";
      out.push(`- \`${change.status}\` \`${change.path}\`${target}${extra}`);
    }
    out.push("");
  }

  if (sections.has("synced")) {
    const stale = (() => {
      try {
        execFileSync("node", ["scripts/sync-core.ts", "--check"], {
          cwd: SVELTE_ROOT,
          stdio: "pipe",
        });
        return false;
      } catch {
        return true;
      }
    })();
    out.push(
      stale
        ? "The synced core differs from this checkout's `lib/`: run `pnpm sync:core` after merging."
        : "The synced core matches this checkout's `lib/`."
    );
    out.push("");
  }

  // Keep the item list honest: items upstream added that the port lacks.
  const ported = existsSync(join(SVELTE_ROOT, "registry.json"))
    ? new Set(
        (
          JSON.parse(
            readFileSync(join(SVELTE_ROOT, "registry.json"), "utf8")
          ) as { items: { name: string }[] }
        ).items.map((item) => item.name)
      )
    : new Set<string>();
  const added = readItems(head).filter(
    (item) => !readItems(mergeBase).includes(item)
  );
  if (added.length > 0) {
    out.push(
      "### New upstream registry items",
      "",
      ...added.map(
        (item) => `- \`${item}\`${ported.has(item) ? " (ported)" : ""}`
      ),
      ""
    );
  }

  console.log(out.join("\n"));
};

main();
