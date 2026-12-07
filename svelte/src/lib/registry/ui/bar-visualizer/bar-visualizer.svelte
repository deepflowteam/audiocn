<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type {
    BarIdle,
    BarLevelsOptions,
  } from "$lib/registry/lib/audio/bar-levels.js";
  import type {
    FrameSource,
    Orientation,
    VisualFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface BarVisualizerProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    /** A visual source; the bars follow its frequency bands. */
    source?: FrameSource<VisualFrame> | null;
    /** Levels, 0..1, for declarative use. */
    levels?: ArrayLike<number>;
    /** Number of bars. Bands are resampled to fit. Default 24. */
    barCount?: number;
    /** Where bars grow from. Default `center`. */
    align?: "center" | "start" | "end";
    /** Symmetric around the middle bar. Default false. */
    mirrored?: boolean;
    /** Resting bar size, 0..1. Default 0.08. */
    minLevel?: number;
    /** What the bars do with no signal. Default `static`. */
    idle?: BarIdle;
    /** Runs a sweep animation, for connecting or thinking states. Default false. */
    loading?: boolean;
    orientation?: Orientation;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { useReducedMotion } from "$lib/registry/hooks/use-reduced-motion.svelte.js";
  import { useVisibility } from "$lib/registry/hooks/use-visibility.svelte.js";
  import { createFrameTask } from "$lib/registry/lib/audio/frame-loop.js";
  import { cn } from "$lib/utils.js";

  import { createBarPainter } from "./painter.js";
  import type { Box } from "./painter.js";

  const DEFAULT_BAR_COUNT = 24;
  const DEFAULT_MIN_LEVEL = 0.08;

  const ALIGN_CLASS = {
    center: "items-center",
    end: "items-end",
    start: "items-start",
  } as const;

  const noop = () => {
    // Nothing to wake before the painter starts.
  };

  let {
    source,
    levels,
    barCount = DEFAULT_BAR_COUNT,
    align = "center",
    mirrored = false,
    minLevel = DEFAULT_MIN_LEVEL,
    idle = "static",
    loading = false,
    orientation: orientationProp,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: BarVisualizerProps = $props();

  const config = useAudioConfig();
  const orientation = $derived(
    orientationProp ?? config.orientation ?? "horizontal"
  );
  const reducedMotion = useReducedMotion();
  const bars = $state<(HTMLSpanElement | null)[]>([]);
  const input: Box<ArrayLike<number> | null> = { current: null };
  const root: Box<HTMLElement | null> = {
    get current() {
      return ref;
    },
  };
  // Wakes the painter when new levels arrive. Settled bars sleep.
  let wake: () => void = noop;
  const visible = useVisibility(
    () => ref,
    (isVisible) => {
      if (isVisible) {
        wake();
      }
    }
  );

  /** Paint levels (0..1) directly. They are resampled to the bar count. */
  export const paint = (next: ArrayLike<number>) => {
    input.current = next;
    wake();
  };

  useFrameSource(
    () => source,
    (frame) => {
      input.current = frame.bands;
      wake();
    }
  );

  // Clear only when levels go from set to unset, so the bars fall instead of
  // freezing, without wiping levels painted through `paint` on re-runs.
  let hadLevels = false;
  // Compared by identity, like React's dependency list.
  const declared = $derived(levels);
  $effect(() => {
    const next = declared;
    untrack(() => {
      if (next) {
        input.current = next;
        hadLevels = true;
      } else if (hadLevels) {
        input.current = null;
        hadLevels = false;
      }
      wake();
    });
  });

  // The painter's dependencies, compared by value like React's dependency
  // list, so an unrelated prop change never rebuilds it.
  const painterKey = $derived(
    JSON.stringify({
      barCount,
      idle,
      loading,
      minLevel,
      mirrored,
      reducedMotion: reducedMotion.current,
    })
  );

  $effect(() => {
    const options = JSON.parse(painterKey) as BarLevelsOptions;
    return untrack(() => {
      const task = createFrameTask(
        createBarPainter({ ...options, bars, input, root, visible })
      );
      wake = task.wake;
      const element = ref;
      return () => {
        wake = noop;
        task.stop();
        if (element) {
          delete element.dataset.active;
        }
      };
    });
  });

  const horizontal = $derived(orientation === "horizontal");
</script>

<div
  bind:this={ref}
  aria-label="Audio visualizer"
  class={cn(
    "flex justify-center gap-(--bar-gap) [--bar-gap:0.1875rem] [--bar-radius:9999px] [--bar-width:0.375rem]",
    horizontal ? "h-16 w-full flex-row" : "h-full w-16 flex-col",
    ALIGN_CLASS[align],
    className
  )}
  data-loading={loading ? "" : undefined}
  data-orientation={orientation}
  data-slot="bar-visualizer"
  role="img"
  {...restProps}
>
  {#each { length: barCount }, index (index)}
    <span
      bind:this={bars[index]}
      class={cn(
        "rounded-(--bar-radius) bg-current",
        horizontal
          ? "h-[calc(var(--bar-level)*100%)] max-w-(--bar-width) min-w-0 flex-1"
          : "max-h-(--bar-width) min-h-0 w-[calc(var(--bar-level)*100%)] flex-1"
      )}
      data-index={index}
      data-slot="bar-visualizer-bar"
      style="--bar-level: {minLevel}"
    ></span>
  {/each}
</div>
