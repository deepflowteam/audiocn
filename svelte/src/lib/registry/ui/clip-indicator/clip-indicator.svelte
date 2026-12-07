<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  import type {
    FrameSource,
    MeterFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef } from "$lib/utils.js";

  export interface ClipIndicatorProps extends WithElementRef<
    HTMLButtonAttributes,
    HTMLButtonElement
  > {
    /** Controlled clip state. When set, the component does no detection. */
    clipping?: boolean;
    /** A meter source; the indicator detects clipping itself. */
    source?: FrameSource<MeterFrame> | null;
    /** Levels at or above this count as a clip. Default −1 dBFS. */
    thresholdDb?: number;
    /** How long the light stays on. `Infinity` latches until reset. Default 1500 ms. */
    holdMs?: number;
    onClippingChange?: (clipping: boolean) => void;
    /** Show the number of clips next to the light. Default false. */
    showCount?: boolean;
    /**
     * Render your own element instead of the `<button>`: spread `props` on it
     * and render `content` (the light, count and live region) inside it. The
     * counterpart of React's `render` prop.
     */
    child?: Snippet<[{ props: Record<string, unknown>; content: Snippet }]>;
  }
</script>

<script lang="ts">
  import { useClipHold } from "$lib/registry/hooks/use-clip-hold.svelte.js";
  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { SILENCE_DB } from "$lib/registry/lib/audio/decibels.js";
  import {
    CLIP_HOLD_MS,
    CLIP_THRESHOLD_DB,
  } from "$lib/registry/lib/audio/zones.js";
  import { cn } from "$lib/utils.js";

  let {
    clipping: clippingProp,
    source,
    thresholdDb = CLIP_THRESHOLD_DB,
    holdMs = CLIP_HOLD_MS,
    onClippingChange,
    showCount = false,
    ref = $bindable(null),
    child,
    class: className,
    children,
    onclick,
    ...restProps
  }: ClipIndicatorProps = $props();

  const loudestPeak = (frame: MeterFrame) => {
    let loudest = SILENCE_DB;
    for (const level of frame.channels) {
      loudest = Math.max(loudest, level.peakDb);
    }
    return loudest;
  };

  const hold = useClipHold(() => ({ holdMs, onClippingChange, thresholdDb }));
  const clipping = $derived(clippingProp ?? hold.clipping);

  useFrameSource(
    () => source,
    (frame) => {
      hold.report(loudestPeak(frame));
    }
  );

  /** Feed a level reading. */
  export const report = (db: number) => {
    hold.report(db);
  };

  /** Turn the light off and clear the count. */
  export const reset = () => {
    hold.reset();
  };

  const mergedProps = $derived({
    "aria-label": clipping
      ? "Clipping. Reset clip indicator"
      : "Clip indicator",
    class: cn(
      "group/clip-indicator text-muted-foreground hover:bg-muted focus-visible:ring-ring/30 data-clipping:text-meter-clip-foreground relative inline-flex h-5 shrink-0 items-center justify-center gap-1 rounded-full px-1 text-xs font-medium transition-colors outline-none after:absolute after:-inset-1 focus-visible:ring-3 pointer-coarse:after:-inset-2.5",
      className
    ),
    "data-clipping": clipping ? "" : undefined,
    "data-slot": "clip-indicator",
    type: "button" as const,
    ...restProps,
    onclick: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
      hold.reset();
      onclick?.(event);
    },
  });
</script>

{#snippet content()}
  {#if children}
    {@render children()}
  {:else}
    <span
      class="size-2 shrink-0 rounded-full bg-muted-foreground/30 transition-colors group-data-clipping/clip-indicator:bg-meter-clip"
      data-slot="clip-indicator-light"
    ></span>
  {/if}
  {#if showCount}
    <span class="tabular-nums" data-slot="clip-indicator-count">
      {hold.count}
    </span>
  {/if}
  <span aria-live="polite" class="sr-only">{clipping ? "Clipping" : ""}</span>
{/snippet}

{#if child}
  {@render child({ content, props: mergedProps })}
{:else}
  <button bind:this={ref} {...mergedProps}>
    {@render content()}
  </button>
{/if}
