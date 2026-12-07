import type { Component } from "svelte";

/**
 * Every example under src/lib/examples/<item>/<example>.svelte, grouped by
 * item. Adding a file is enough for it to show up in the playground.
 */
const modules = import.meta.glob<{ default: Component }>("./*/*.svelte", {
  eager: true,
});

export interface Example {
  name: string;
  component: Component;
}

const byItem = new Map<string, Example[]>();
for (const [path, module] of Object.entries(modules)) {
  const [, item = "", file = ""] = path.split("/");
  const name = file.replace(/\.svelte$/, "");
  byItem.set(item, [
    ...(byItem.get(item) ?? []),
    { component: module.default, name },
  ]);
}

/** Example names put the `-demo` first, then alphabetical. */
const rank = (item: string, name: string) =>
  name === `${item}-demo` ? `0${name}` : `1${name}`;

export const exampleItems = (): string[] => [...byItem.keys()].toSorted();

export const examplesFor = (item: string): Example[] =>
  (byItem.get(item) ?? []).toSorted((a, b) =>
    rank(item, a.name).localeCompare(rank(item, b.name))
  );
