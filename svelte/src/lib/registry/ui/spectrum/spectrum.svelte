<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type {
    FrameSource,
    VisualFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef } from "$lib/utils.js";

  import type { SpectrumVariant } from "./context.js";

  export interface SpectrumProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    source?: FrameSource<VisualFrame> | null;
    /** Default `bars`. */
    variant?: SpectrumVariant;
    /** The level range the bands cover. Match your analyser. Default −100 / −30. */
    minDb?: number;
    maxDb?: number;
    /** The frequency range the bands cover. Match your analyser. Default 40 / 16000. */
    minHz?: number;
    maxHz?: number;
    /** Frequency axis law. Default `log`. */
    scale?: "log" | "linear";
    /** Keep falling peak markers. Default false. */
    peakHold?: boolean;
    /** Draw grid lines. Default true. */
    grid?: boolean;
  }
</script>

<script lang="ts">
  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { linearTaper, logTaper } from "$lib/registry/lib/audio/taper.js";
  import { cn } from "$lib/utils.js";

  import { setSpectrum } from "./context.js";
  import type { Box } from "./context.js";
  import SpectrumCanvas from "./spectrum-canvas.svelte";
  import SpectrumFrequencyAxis from "./spectrum-frequency-axis.svelte";
  import SpectrumLevelAxis from "./spectrum-level-axis.svelte";

  let {
    source,
    variant = "bars",
    minDb = -100,
    maxDb = -30,
    minHz = 40,
    maxHz = 16_000,
    scale = "log",
    peakHold = false,
    grid = true,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: SpectrumProps = $props();

  const frameRef: Box<VisualFrame | null> = { current: null };
  const versionRef: Box<number> = { current: 0 };

  useFrameSource(
    () => source,
    (frame) => {
      frameRef.current = frame;
      versionRef.current += 1;
    }
  );

  // Compared by value, like React's memoised context, so the canvases only
  // rebuild their painters when a setting really changes.
  const settingsKey = $derived(
    JSON.stringify({
      grid,
      maxDb,
      maxHz,
      minDb,
      minHz,
      peakHold,
      scale,
      variant,
    })
  );
  const settings = $derived.by(() => {
    const parsed = JSON.parse(settingsKey) as {
      grid: boolean;
      maxDb: number;
      maxHz: number;
      minDb: number;
      minHz: number;
      peakHold: boolean;
      scale: "log" | "linear";
      variant: SpectrumVariant;
    };
    return {
      ...parsed,
      frequencyTaper:
        parsed.scale === "log"
          ? logTaper(parsed.minHz, parsed.maxHz)
          : linearTaper(parsed.minHz, parsed.maxHz),
    };
  });

  setSpectrum({
    frameRef,
    get frequencyTaper() {
      return settings.frequencyTaper;
    },
    get grid() {
      return settings.grid;
    },
    get maxDb() {
      return settings.maxDb;
    },
    get maxHz() {
      return settings.maxHz;
    },
    get minDb() {
      return settings.minDb;
    },
    get minHz() {
      return settings.minHz;
    },
    get peakHold() {
      return settings.peakHold;
    },
    get variant() {
      return settings.variant;
    },
    versionRef,
  });
</script>

<div
  bind:this={ref}
  aria-label="Frequency spectrum"
  class={cn(
    "grid h-40 w-full grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-1 [--spectrum-grid:var(--border)] [--spectrum-peak:var(--foreground)] [--spectrum:var(--primary)]",
    className
  )}
  data-slot="spectrum"
  data-variant={variant}
  role="img"
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <SpectrumLevelAxis />
    <SpectrumCanvas />
    <SpectrumFrequencyAxis />
  {/if}
</div>
