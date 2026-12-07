<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type {
    FrameSource,
    VisualFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface LiveWaveformProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    source?: FrameSource<VisualFrame> | null;
    /** `scrolling` shows the level history; `static` shows the current frame. Default `static`. */
    mode?: "scrolling" | "static";
    /** Default `bars`. `line` draws the waveform trace. */
    variant?: "bars" | "line" | "mirror";
    /** Bar width in pixels. Default 3. */
    barWidth?: number;
    /** Gap between bars in pixels. Default 1. */
    barGap?: number;
    /** Bar corner radius in pixels. Default 1.5. */
    barRadius?: number;
    /** Smallest bar height in pixels. Default 4. */
    minBarHeight?: number;
    /** Line width for the `line` variant. Default 1.5. */
    lineWidth?: number;
    /** Fade the left and right edges. Default true. */
    fadeEdges?: boolean;
    /** Width of the fade in pixels. Default 24. */
    fadeWidth?: number;
    /** When false, shows an idle dotted line. Default true. */
    active?: boolean;
    /** Visual gain. Default 1. */
    sensitivity?: number;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { useReducedMotion } from "$lib/registry/hooks/use-reduced-motion.svelte.js";
  import { useVisibility } from "$lib/registry/hooks/use-visibility.svelte.js";
  import { createFrameTask } from "$lib/registry/lib/audio/frame-loop.js";
  import { createHistoryPlayback } from "$lib/registry/lib/audio/history-playback.js";
  import { cn } from "$lib/utils.js";

  import {
    COLOR_REFRESH_FRAMES,
    REDUCED_MOTION_INTERVAL_MS,
    drawBars,
    drawIdle,
    drawLine,
    fade,
    observeTheme,
  } from "./painter.js";
  import type { DrawOptions, Size } from "./painter.js";

  const noop = () => {
    // Nothing to wake before the painter starts.
  };

  let {
    source,
    mode = "static",
    variant = "bars",
    barWidth = 3,
    barGap = 1,
    barRadius = 1.5,
    minBarHeight = 4,
    lineWidth = 1.5,
    fadeEdges = true,
    fadeWidth = 24,
    active = true,
    sensitivity = 1,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: LiveWaveformProps = $props();

  const reducedMotion = useReducedMotion();
  let canvas = $state<HTMLCanvasElement | null>(null);
  // Wakes the painter when there is something new to draw. A drawn canvas
  // sleeps until then.
  let wake: () => void = noop;
  const visible = useVisibility(
    () => canvas,
    (isVisible) => {
      if (isVisible) {
        wake();
      }
    }
  );
  let latest: VisualFrame | null = null;
  let dirty = true;
  const historyPlayback = createHistoryPlayback();
  let sourceSeen = false;
  let previousSource: FrameSource<VisualFrame> | null | undefined;

  // Compared by identity, like React's dependency list.
  const currentSource = $derived(source);
  $effect(() => {
    const current = currentSource;
    untrack(() => {
      if (sourceSeen && previousSource !== current) {
        historyPlayback.clear();
        latest = null;
        dirty = true;
        wake();
      }
      sourceSeen = true;
      previousSource = current;
    });
  });

  /** Paint a frame directly. */
  export const paint = (frame: VisualFrame) => {
    latest = frame;
    dirty = true;
    wake();
  };

  /** Clear the canvas and forget the last frame. */
  export const clear = () => {
    historyPlayback.clear();
    latest = null;
    dirty = true;
    wake();
  };

  useFrameSource(() => currentSource, paint);

  // The painter's dependencies, compared by value like React's dependency
  // list, so an unrelated prop change never rebuilds it.
  const painterKey = $derived(
    JSON.stringify({
      active,
      barGap,
      barRadius,
      barWidth,
      fadeEdges,
      fadeWidth,
      lineWidth,
      minBarHeight,
      mode,
      reduced: reducedMotion.current,
      sensitivity,
      variant,
    })
  );

  $effect(() => {
    const { reduced, ...options } = JSON.parse(painterKey) as DrawOptions & {
      reduced: boolean;
    };
    return untrack(() => {
      const element = canvas;
      const context = element?.getContext("2d");
      if (!(element && context)) {
        return;
      }
      const size: Size = { height: 0, ratio: 1, width: 0 };
      let color = "";
      let framesSinceColor = COLOR_REFRESH_FRAMES;
      let lastPaintMs = 0;
      let wakeTask = noop;
      let lastScrollProgress = 1;
      dirty = true;

      const resize = () => {
        const rect = element.getBoundingClientRect();
        size.ratio = window.devicePixelRatio || 1;
        size.width = rect.width;
        size.height = rect.height;
        element.width = Math.max(1, Math.round(rect.width * size.ratio));
        element.height = Math.max(1, Math.round(rect.height * size.ratio));
        framesSinceColor = COLOR_REFRESH_FRAMES;
        dirty = true;
        wakeTask();
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(element);

      const tick = (nowMs: number): boolean => {
        framesSinceColor += 1;
        if (framesSinceColor >= COLOR_REFRESH_FRAMES) {
          framesSinceColor = 0;
          const next = getComputedStyle(element).color;
          if (next !== color) {
            color = next;
            dirty = true;
          }
        }
        let frame = latest;
        let scrollProgress = 1;
        if (
          frame &&
          options.active &&
          options.mode === "scrolling" &&
          !reduced
        ) {
          ({ frame, progress: scrollProgress } = historyPlayback.read(
            frame,
            nowMs
          ));
        } else {
          historyPlayback.clear();
        }
        if (scrollProgress !== lastScrollProgress) {
          dirty = true;
        }
        // Off screen it stays dirty, so it repaints when it comes back.
        if (size.width === 0 || !visible.current) {
          return false;
        }
        if (!dirty) {
          return scrollProgress < 1;
        }
        if (reduced && nowMs - lastPaintMs < REDUCED_MOTION_INTERVAL_MS) {
          return true;
        }
        lastPaintMs = nowMs;
        lastScrollProgress = scrollProgress;
        dirty = false;

        context.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
        context.clearRect(0, 0, size.width, size.height);
        context.fillStyle = color;
        context.strokeStyle = color;

        if (!(options.active && frame)) {
          drawIdle(context, size, options);
          return false;
        }
        if (options.variant === "line") {
          drawLine(context, size, frame, options, scrollProgress);
        } else {
          drawBars(context, size, frame, options, scrollProgress);
        }
        if (options.fadeEdges) {
          fade(context, size, options.fadeWidth);
        }
        return scrollProgress < 1;
      };

      const task = createFrameTask(tick);
      wakeTask = task.wake;
      wake = task.wake;
      const stopObservingTheme = observeTheme(() => {
        framesSinceColor = COLOR_REFRESH_FRAMES;
        task.wake();
      });
      return () => {
        wake = noop;
        task.stop();
        observer.disconnect();
        stopObservingTheme();
      };
    });
  });
</script>

<div
  bind:this={ref}
  aria-label="Live waveform"
  class={cn("relative h-16 w-full [--waveform:currentColor]", className)}
  data-active={active ? "" : undefined}
  data-mode={mode}
  data-slot="live-waveform"
  data-variant={variant}
  role="img"
  {...restProps}
>
  <canvas
    bind:this={canvas}
    class="absolute inset-0 size-full text-(--waveform)"
    data-slot="live-waveform-canvas"
  ></canvas>
</div>
