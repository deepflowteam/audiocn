<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { FrameSource } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef } from "$lib/utils.js";

  import type { WaveformVariant } from "./context.js";

  export interface WaveformProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    /** Peaks, 0..1, from `useWaveformData`. */
    peaks: ArrayLike<number> | null;
    /** Length in seconds. */
    duration: number;
    /** Playhead position in seconds. */
    currentTime?: number;
    defaultCurrentTime?: number;
    /** A smooth playhead with no Svelte updates. */
    time?: FrameSource<number> | null;
    /** Fires while seeking. */
    onSeek?: (time: number) => void;
    /** Fires when the pointer is released or after keyboard seeking. */
    onSeekCommitted?: (time: number) => void;
    /** Seconds per arrow key. Default 5. */
    step?: number;
    /** Seconds per Shift+arrow. Default 15. */
    largeStep?: number;
    /** Default `bars`. */
    variant?: WaveformVariant;
    /** Bar width in pixels. Default 2. */
    barWidth?: number;
    /** Gap in pixels. Default 1. */
    barGap?: number;
    /** Corner radius in pixels. Default 1. */
    barRadius?: number;
    /** When false, the waveform is display only. Default true. */
    interactive?: boolean;
    loading?: boolean;
    disabled?: boolean;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { formatTime } from "$lib/registry/lib/audio/time.js";
  import { cn } from "$lib/utils.js";

  import { isInteractive, seekTarget, setWaveform } from "./context.js";
  import type { Box } from "./painter.js";
  import WaveformCanvas from "./waveform-canvas.svelte";
  import WaveformCursor from "./waveform-cursor.svelte";

  let {
    peaks,
    duration,
    currentTime,
    defaultCurrentTime = 0,
    time,
    onSeek,
    onSeekCommitted,
    step = 5,
    largeStep = 15,
    variant = "bars",
    barWidth = 2,
    barGap = 1,
    barRadius = 1,
    interactive = true,
    loading = false,
    disabled = false,
    ref = $bindable(null),
    class: className,
    style,
    children,
    ...restProps
  }: WaveformProps = $props();

  // svelte-ignore state_referenced_locally
  let internalTime = $state(defaultCurrentTime);
  const shownTime = $derived(currentTime ?? internalTime);
  const progress: Box<number> = { current: 0 };
  let latestTime = 0;
  let hover = $state<number | null>(null);
  let dragging = $state(false);

  const timeToPosition = (value: number) =>
    duration > 0 ? clamp(value / duration, 0, 1) : 0;

  const writeProgress = (value: number) => {
    latestTime = value;
    progress.current = timeToPosition(value);
    ref?.style.setProperty("--waveform-position", progress.current.toFixed(5));
  };

  $effect(() => {
    const value = shownTime;
    // A new range moves the playhead; a new inline style would wipe it.
    void duration;
    void style;
    untrack(() => {
      writeProgress(value);
    });
  });

  useFrameSource(() => time, writeProgress);

  const seekTo = (value: number, commit: boolean) => {
    const next = clamp(value, 0, duration);
    writeProgress(next);
    if (currentTime === undefined) {
      internalTime = next;
    }
    onSeek?.(next);
    if (commit) {
      onSeekCommitted?.(next);
    }
  };

  const timeAtPointer = (
    event: PointerEvent & { currentTarget: EventTarget & HTMLElement }
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const position = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    return position * duration;
  };

  const active = $derived(
    isInteractive(interactive, disabled, loading, duration)
  );

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!active) {
      return;
    }
    const next = seekTarget(
      event.key,
      latestTime,
      event.shiftKey ? largeStep : step,
      duration
    );
    if (next !== null) {
      event.preventDefault();
      seekTo(next, true);
    }
  };

  type RootPointerEvent = PointerEvent & {
    currentTarget: EventTarget & HTMLDivElement;
  };

  /** Pointer seeking and hover tracking for the waveform root. */
  const pointerHandlers = {
    onpointerdown: (event: RootPointerEvent) => {
      if (event.button !== 0) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      dragging = true;
      seekTo(timeAtPointer(event), false);
    },
    onpointerleave: () => {
      hover = null;
    },
    onpointermove: (event: RootPointerEvent) => {
      const at = timeAtPointer(event);
      hover = at;
      if (dragging) {
        seekTo(at, false);
      }
    },
    onpointerup: (event: RootPointerEvent) => {
      if (!dragging) {
        return;
      }
      dragging = false;
      seekTo(timeAtPointer(event), true);
    },
  };

  // Leaving still clears the hover, so turning interactivity off mid-hover
  // (while a track loads) doesn't leave a stale line.
  const interactiveProps = $derived(
    active
      ? {
          "aria-valuemax": Math.round(duration),
          "aria-valuemin": 0,
          "aria-valuenow": Math.round(shownTime),
          "aria-valuetext": `${formatTime(shownTime)} of ${formatTime(duration)}`,
          onkeydown: handleKeyDown,
          ...pointerHandlers,
          role: "slider" as const,
          tabindex: 0,
        }
      : { onpointerleave: pointerHandlers.onpointerleave }
  );

  setWaveform({
    get barGap() {
      return barGap;
    },
    get barRadius() {
      return barRadius;
    },
    get barWidth() {
      return barWidth;
    },
    get duration() {
      return duration;
    },
    get hover() {
      return hover;
    },
    get interactive() {
      return active;
    },
    get loading() {
      return loading;
    },
    get peaks() {
      return peaks;
    },
    progress,
    timeToPosition: (value: number) => timeToPosition(value),
    get variant() {
      return variant;
    },
  });
</script>

<div
  bind:this={ref}
  class={cn(
    "group/waveform relative h-20 w-full touch-none rounded-lg outline-none select-none [--waveform-cursor:var(--foreground)] [--waveform-position:0] [--waveform-progress:var(--primary)] [--waveform:var(--muted-foreground)] focus-visible:ring-3 focus-visible:ring-ring/30 data-disabled:opacity-50",
    className
  )}
  data-disabled={disabled ? "" : undefined}
  data-dragging={dragging ? "" : undefined}
  data-loading={loading ? "" : undefined}
  data-slot="waveform"
  data-variant={variant}
  {style}
  {...interactiveProps}
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <WaveformCanvas />
    <WaveformCursor />
  {/if}
</div>
