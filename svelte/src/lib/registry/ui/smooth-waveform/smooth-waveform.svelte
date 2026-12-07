<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type {
    FrameSource,
    VisualFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  import type { SmoothWaveformMode } from "./painter.js";

  export interface SmoothWaveformProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    source?: FrameSource<VisualFrame> | null;
    /**
     * `wave` draws a smooth wave shaped by the frequency bands. `scope` draws
     * the signal itself, like an oscilloscope. Default `wave`.
     */
    mode?: SmoothWaveformMode;
    /** Runs a pulse along the line, for connecting or thinking states. Default false. */
    loading?: boolean;
    /** Visual gain. Default 1. */
    sensitivity?: number;
    /** Line width in pixels. Default 2. */
    lineWidth?: number;
    /** Fade the left and right ends. Default true. */
    fadeEdges?: boolean;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { useReducedMotion } from "$lib/registry/hooks/use-reduced-motion.svelte.js";
  import { useVisibility } from "$lib/registry/hooks/use-visibility.svelte.js";
  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { subscribeFrame } from "$lib/registry/lib/audio/frame-loop.js";
  import { createWaveLine } from "$lib/registry/lib/audio/wave-line.js";
  import type { WaveLineOptions } from "$lib/registry/lib/audio/wave-line.js";
  import { cn } from "$lib/utils.js";

  import {
    COLOR_REFRESH_FRAMES,
    DEFAULT_LINE_WIDTH,
    POINT_SPACING_PX,
    REDUCED_MOTION_INTERVAL_MS,
    drawLine,
    fadeEnds,
  } from "./painter.js";
  import type { Size } from "./painter.js";

  let {
    source,
    mode = "wave",
    loading = false,
    sensitivity = 1,
    lineWidth = DEFAULT_LINE_WIDTH,
    fadeEdges = true,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: SmoothWaveformProps = $props();

  const reducedMotion = useReducedMotion();
  const visible = useVisibility(() => ref);
  let canvas = $state<HTMLCanvasElement | null>(null);
  let latest: VisualFrame | null = null;

  /** Paint a frame directly. */
  export const paint = (frame: VisualFrame) => {
    latest = frame;
  };

  /** Forget the last frame, so the line falls flat. */
  export const clear = () => {
    latest = null;
  };

  useFrameSource(() => source, paint);

  // Stroke options are read each paint, so changing them doesn't rebuild the
  // line and snap it flat.
  const readStroke = () => ({ fade: fadeEdges, width: lineWidth });

  // The painter's dependencies, compared by value like React's dependency
  // list, so an unrelated prop change never rebuilds it.
  const lineKey = $derived(
    JSON.stringify({
      loading,
      mode,
      reducedMotion: reducedMotion.current,
      sensitivity,
    })
  );

  $effect(() => {
    const options = JSON.parse(lineKey) as WaveLineOptions;
    return untrack(() => {
      const root = ref;
      const context = canvas?.getContext("2d");
      if (!(root && canvas && context)) {
        return;
      }
      const element = canvas;
      const line = createWaveLine(options);
      const size: Size = { height: 0, ratio: 1, width: 0 };
      let { color } = getComputedStyle(element);
      let framesSinceColor = 0;
      let lastPaintMs = 0;
      let active = false;

      const resize = () => {
        const rect = element.getBoundingClientRect();
        size.ratio = window.devicePixelRatio || 1;
        size.width = rect.width;
        size.height = rect.height;
        element.width = Math.max(1, Math.round(rect.width * size.ratio));
        element.height = Math.max(1, Math.round(rect.height * size.ratio));
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(element);

      const tick = (nowMs: number) => {
        if (!visible.current || size.width === 0) {
          return;
        }
        framesSinceColor += 1;
        if (framesSinceColor >= COLOR_REFRESH_FRAMES) {
          framesSinceColor = 0;
          ({ color } = getComputedStyle(element));
        }
        if (
          options.reducedMotion &&
          nowMs - lastPaintMs < REDUCED_MOTION_INTERVAL_MS
        ) {
          return;
        }
        lastPaintMs = nowMs;
        const count = Math.round(size.width / POINT_SPACING_PX) + 1;
        const nextActive = line.step(nowMs, latest, count);
        if (nextActive !== active) {
          active = nextActive;
          root.toggleAttribute("data-active", active);
        }
        context.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
        context.clearRect(0, 0, size.width, size.height);
        context.strokeStyle = color;
        const stroke = readStroke();
        drawLine(
          context,
          line,
          size,
          clamp(stroke.width, 0.5, size.height / 2)
        );
        if (stroke.fade) {
          fadeEnds(context, size);
        }
      };

      const unsubscribe = subscribeFrame(tick);
      return () => {
        unsubscribe();
        observer.disconnect();
        delete root.dataset.active;
      };
    });
  });
</script>

<div
  bind:this={ref}
  aria-label="Audio waveform"
  class={cn("relative h-24 w-full [--waveform:currentColor]", className)}
  data-loading={loading ? "" : undefined}
  data-mode={mode}
  data-slot="smooth-waveform"
  role="img"
  {...restProps}
>
  <canvas
    bind:this={canvas}
    aria-hidden="true"
    class="absolute inset-0 size-full text-(--waveform)"
    data-slot="smooth-waveform-canvas"
  ></canvas>
</div>
