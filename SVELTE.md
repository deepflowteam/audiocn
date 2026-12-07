# audiocn for Svelte

This fork of [audiocn/ui](https://github.com/audiocn/ui) (MIT) adds a Svelte 5 port of the components, hooks and blocks, published as a [shadcn-svelte](https://shadcn-svelte.com) registry. The React library, docs site and registry stay upstream's and untouched, apart from four config lines that keep upstream's lint, types and tests out of `svelte/`, so upstream changes merge cleanly.

## What the fork adds

| Path | What |
| --- | --- |
| `svelte/` | A SvelteKit project: the registry sources, a playground and the tests. Its own pnpm project and lockfile |
| `svelte/src/lib/registry/ui/<item>/` | Port of `components/ui/<item>.tsx`, one folder per component |
| `svelte/src/lib/registry/hooks/` | Port of `hooks/` as `<name>.svelte.ts` |
| `svelte/src/lib/registry/lib/` | `lib/audio/*` and `lib/electric.ts`, **synced** byte for byte by `scripts/sync-core.ts` |
| `svelte/src/lib/registry/blocks/` | Port of `components/blocks/` |
| `svelte/src/lib/examples/<item>/` | Port of `components/examples/<item>-*.tsx`. Every file shows up in the playground at `/<item>` |
| `svelte/scripts/sync-core.ts` | Copies the framework-free modules from upstream (`pnpm sync:core`, `pnpm sync:core:check`) |
| `svelte/scripts/build-registry.ts` | Writes `svelte/registry.json` from upstream's `registry.json`; `pnpm registry:build` then writes `svelte/static/r/` |
| `svelte/scripts/check-copies.ts` | Fails when copies of a helper an item carries in its own folder (e.g. `slider-press.ts`) drift apart |
| `svelte/scripts/upstream-report.ts` | Lists upstream changes and the Svelte files that mirror them |
| `.github/workflows/svelte-ci.yml` | Checks the port and that the committed registry is current |
| `.github/workflows/upstream-sync.yml` | Daily upstream sync pull request |

## Install from the registry

The registry is generated into `svelte/static/r/` and served straight from this repository's `main` branch, so a push publishes it:

```bash
npx shadcn-svelte@latest add https://raw.githubusercontent.com/deepflowteam/audiocn/main/svelte/static/r/level-meter.json
```

Dependencies between audiocn items are full URLs to the same folder, so the CLI pulls in `core`, the hooks and the parts an item needs. Stock components (`button`, `select`, …) come from the official shadcn-svelte registry.

Things to know when installing:

- `core` adds the meter and channel colours to your global CSS, and the CLI asks before it changes that file, even with `-y`. Answer the prompt. Without a terminal (CI, scripts) the CLI exits 0 at that prompt without writing the CSS or installing packages; there, add `-o` as well, which also overwrites files you already have.
- SvelteKit 3 projects use `#lib` instead of `$lib`. Pass `#lib` aliases to `shadcn-svelte init` (`--lib-alias '#lib' --utils-alias '#lib/utils' --hooks-alias '#lib/hooks' --components-alias '#lib/components' --ui-alias '#lib/components/ui'`), or keep `$lib` with `alias: { $lib: "src/lib" }` in the `sveltekit()` plugin options. Imports are rewritten either way.
- The CLI also writes `--meter-clip: var(--meter-clip)`-style lines into `@theme inline` for the colours defined with `var()` or `color-mix()`. They are harmless: your `:root` and `.dark` values win.

Then use it like the React version, with Svelte's compound-component style:

```svelte
<script lang="ts">
  import * as LevelMeter from "$lib/components/ui/level-meter/index.js";
  import { useDemoSignal } from "$lib/hooks/use-demo-signal.svelte.js";

  const signal = useDemoSignal(() => ({ channels: 2, kind: "music" }));
</script>

<LevelMeter.Root aria-label="Program level" source={signal.meter}>
  <LevelMeter.Channels>
    <LevelMeter.Channel index={0}>
      <LevelMeter.Track><LevelMeter.Bar /><LevelMeter.Hold /></LevelMeter.Track>
    </LevelMeter.Channel>
    <LevelMeter.Scale />
  </LevelMeter.Channels>
  <LevelMeter.Value />
  <LevelMeter.Clip />
</LevelMeter.Root>
```

`<LevelMeter source={…} />` with no children renders the default layout, as in React. Every part is also exported under its React name (`LevelMeterBar`, …).

## Working on the port

```bash
cd svelte
pnpm install
pnpm dev               # playground: / lists the items, /<item> shows its examples
pnpm check             # sync check, Prettier, svelte-check, Vitest
pnpm registry:build    # regenerate registry.json and static/r/ (commit both)
```

`svelte/` formats itself with Prettier; upstream's Ultracite setup ignores it.

## Keeping up with upstream

Every day `upstream-sync.yml` fetches upstream `main`. When there are new commits, it pushes them to `upstream-main` and opens or updates the pull request **Sync upstream audiocn/ui** into `main`. The pull request lists:

- the upstream commits;
- whether the merge is clean, and if so the results of the Svelte checks on the merged tree;
- every changed React file with its Svelte counterpart (from `svelte/scripts/upstream-report.ts`).

To process one:

1. Merge it, resolving conflicts if the workflow reported any. Upstream files should merge as they are; conflicts can only come from `tsconfig.json`, `vitest.config.ts`, `oxlint.config.ts` and `oxfmt.config.ts`, where the fork excludes `svelte/`.
2. Run `pnpm sync:core` in `svelte/`. It rewrites the synced copies of `lib/audio/*`, `lib/electric.ts` and the framework-free heads of hooks (`*.core.ts`). It fails loudly when an upstream module starts importing something without a Svelte counterpart.
3. For each file under **Mirror in the Svelte port**, apply the same change to its counterpart. **No Svelte counterpart found** means a new or renamed React file: port it.
4. Under **Shared theme**, copy new or changed tokens from `app/globals.css` into `svelte/src/app.css`.
5. Run `pnpm check` and `pnpm registry:build`, and commit `svelte/registry.json` and `svelte/static/r/`. CI fails when the committed registry is out of date.
6. Check the changed items in the playground (`pnpm dev`).

Run the report locally at any time:

```bash
git fetch upstream main   # remote: https://github.com/audiocn/ui.git
node svelte/scripts/upstream-report.ts main upstream/main
```

## Porting conventions

**Layout.** `components/ui/foo.tsx` becomes the folder `ui/foo/`: one `.svelte` file per part (`foo.svelte` for the root, `foo-bar.svelte` for `FooBar`), shared logic in `.ts` files next to them (`context.ts` for the context and variants, `painter.ts` for frame painters), and an `index.ts` that exports each part twice, as `Root`/`Bar` and as `Foo`/`FooBar`, plus the types and helpers the React file exports. Framework-free code that only exists inside a React file is copied over as it is.

**Never edit synced files** (`registry/lib/**`, `hooks/*.core.ts`): change upstream's file and run `pnpm sync:core`. When a whole upstream hook file except the hook itself is framework-free, add it to `HOOK_HEADS` in `scripts/sync-core.ts` and write only the hook in `<name>.svelte.ts`.

**Same DOM.** Keep `data-slot`, every `data-*` and ARIA attribute, element types, CSS variables and Tailwind classes as upstream has them, so upstream's styling and tests carry over. Upstream's tests are the spec.

**Props.** Props come from `$props()` with the same names and defaults. `className` is `class`, `style` is a string (append the caller's after the component's custom properties: `style="--x: {x}; {style ?? ''}"`), and `children` is a snippet. Element props extend `WithElementRef<HTMLAttributes<…>>` from `$lib/utils.js`, with `ref = $bindable(null)` and `bind:this={ref}`.

**Hooks** are functions in `<name>.svelte.ts` that keep the React name (`useClipHold`). Options that can change are passed as a getter, `useClipHold(() => ({ holdMs }))`, and reactive results are returned as getters on an object (`hold.clipping`). They run `$effect` inside, so call them during component initialisation, like React hooks.

**Refs and imperative handles.** A `RefObject` the code only reads becomes a plain `{ current }` box (`Box` in `level-meter/painter.ts`). `actionsRef` becomes functions exported from the component (`export const reset = …`), which callers reach with `bind:this`; keep the `FooActions` interface in `index.ts`.

**Render props.** Base UI's `render` prop becomes a `child` snippet that receives the merged `props` (and `content` when the component has inner content to keep), in the shape bits-ui uses.

**Context.** Use `createContext` from `svelte`. Context values are objects of getters over `$derived` state, so parts read live values without the root re-creating the object. The `useFoo("Part")` accessor throws the same message as React.

**Effects.** `useEffect` becomes `$effect`. Read the dependencies first, then do the work inside `untrack(() => …)`, so the effect re-runs on exactly the React dependency list. `useEffectEvent` callbacks need nothing: read props at call time. `useMemo` is `$derived`. Painters that write CSS variables and attributes every frame stay outside Svelte's reactivity, exactly as they stay outside React.

**Variants.** `cva` becomes `tv` from `tailwind-variants`, with the same class strings.

**Primitives.** Base UI parts become their bits-ui counterparts (`Slider`, `Select`, `Toggle`, `Switch`, `Tabs`, `Popover`, `Tooltip`, `ContextMenu`, `Menu`, `ScrollArea`, `Separator`). bits-ui has no `NumberField`: build it in the component's folder, with Base UI's behaviour (role `spinbutton`, `aria-valuenow`/`min`/`max`, arrow keys, Page Up/Down, Home/End, commit on blur and Enter). Stock shadcn components (`button`, `select`, `badge`, `kbd`, …) are the shadcn-svelte ones already in `registry/ui/`; import them from `$lib/registry/ui/<name>/index.js`. Icons: `@phosphor-icons/react` becomes `phosphor-svelte` (same icon names).

**Imports.** Registry files import each other through the registry aliases (`$lib/registry/ui/…`, `$lib/registry/hooks/…`, `$lib/registry/lib/…`, `$lib/utils.js`) with `.js` extensions. The shadcn-svelte CLI rewrites these to the installing project's aliases; relative imports are fine inside one component folder.

**Tests.** Port upstream's `*.test.tsx` to `@testing-library/svelte` next to the component (`ui/foo/foo.test.ts`). `src/test/fake-frames.ts` drives `requestAnimationFrame` and timers like upstream's `test/fake-frames.ts`. Components that need children in a test get a small wrapper in `ui/foo/__tests__/`; the registry build leaves `*.test.ts` and `__tests__/` out.

**Examples.** Port each `components/examples/<item>-*.tsx` to `src/lib/examples/<item>/<item>-*.svelte` with the same name; the playground picks it up.
