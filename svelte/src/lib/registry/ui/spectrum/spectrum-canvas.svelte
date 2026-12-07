<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLCanvasAttributes } from "svelte/elements";

  import { useReducedMotion } from "$lib/registry/hooks/use-reduced-motion.svelte.js";
  import { useVisibility } from "$lib/registry/hooks/use-visibility.svelte.js";
  import { subscribeFrame } from "$lib/registry/lib/audio/frame-loop.js";
  import { cn } from "$lib/utils.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  import { useSpectrum } from "./context.js";
  import {
    COLOR_REFRESH_FRAMES,
    FRAME_MS,
    PEAK_RELEASE_PER_FRAME,
    REDUCED_MOTION_INTERVAL_MS,
    drawBars,
    drawCurve,
    drawGrid,
    drawPeaks,
    readColors,
  } from "./painter.js";
  import type { Size } from "./painter.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: WithElementRef<
    WithoutChildren<HTMLCanvasAttributes>,
    HTMLCanvasElement
  > = $props();

  const spectrum = useSpectrum("SpectrumCanvas");
  const reducedMotion = useReducedMotion();
  const visible = useVisibility(() => ref);

  $effect(() => {
    // Every setting is a dependency: a change rebuilds the painter.
    const settings = {
      frequencyTaper: spectrum.frequencyTaper,
      grid: spectrum.grid,
      maxDb: spectrum.maxDb,
      maxHz: spectrum.maxHz,
      minDb: spectrum.minDb,
      minHz: spectrum.minHz,
      peakHold: spectrum.peakHold,
      variant: spectrum.variant,
    };
    const reduced = reducedMotion.current;
    return untrack(() => {
      const canvas = ref;
      const context = canvas?.getContext("2d");
      if (!(canvas && context)) {
        return;
      }
      const { frameRef, versionRef } = spectrum;
      const { grid, peakHold, variant } = settings;
      const size: Size = { height: 0, ratio: 1, width: 0 };
      let colors = readColors(canvas);
      let framesSinceColor = 0;
      let peaks = new Float32Array(0);
      let lastPaintMs = 0;
      // Each canvas keeps its own state, so two in one Spectrum both paint.
      let dirty = true;
      let paintedVersion = -1;

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        size.ratio = window.devicePixelRatio || 1;
        size.width = rect.width;
        size.height = rect.height;
        canvas.width = Math.max(1, Math.round(rect.width * size.ratio));
        canvas.height = Math.max(1, Math.round(rect.height * size.ratio));
        dirty = true;
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);

      const shouldPaint = (nowMs: number) => {
        framesSinceColor += 1;
        if (framesSinceColor >= COLOR_REFRESH_FRAMES) {
          framesSinceColor = 0;
          const next = readColors(canvas);
          if (
            next.grid !== colors.grid ||
            next.line !== colors.line ||
            next.peak !== colors.peak
          ) {
            colors = next;
            dirty = true;
          }
        }
        const stale = dirty || versionRef.current !== paintedVersion;
        if (!stale || size.width === 0 || !visible.current) {
          return false;
        }
        return !reduced || nowMs - lastPaintMs >= REDUCED_MOTION_INTERVAL_MS;
      };

      const draw = (nowMs: number) => {
        if (!shouldPaint(nowMs)) {
          return;
        }
        const elapsedMs = lastPaintMs === 0 ? 0 : nowMs - lastPaintMs;
        lastPaintMs = nowMs;
        dirty = false;
        paintedVersion = versionRef.current;
        context.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
        context.clearRect(0, 0, size.width, size.height);
        if (grid) {
          drawGrid(context, size, settings, colors.grid);
        }
        const bands = frameRef.current?.bands;
        if (!bands || bands.length === 0) {
          return;
        }
        context.fillStyle = colors.line;
        context.strokeStyle = colors.line;
        if (variant === "bars") {
          drawBars(context, size, bands);
        } else {
          drawCurve(context, size, bands, variant === "area");
        }
        if (peakHold) {
          if (peaks.length !== bands.length) {
            peaks = new Float32Array(bands.length);
          }
          context.fillStyle = colors.peak;
          // Decay by elapsed time, not per paint, so peaks fall at the same
          // speed at 60 Hz, at 120 Hz and with reduced motion.
          dirty = drawPeaks(
            context,
            size,
            bands,
            peaks,
            PEAK_RELEASE_PER_FRAME ** (elapsedMs / FRAME_MS)
          );
        }
      };

      const unsubscribe = subscribeFrame(draw);
      return () => {
        unsubscribe();
        observer.disconnect();
      };
    });
  });
</script>

<canvas
  bind:this={ref}
  aria-hidden="true"
  class={cn("[grid-column:2] [grid-row:1] size-full min-h-0", className)}
  data-slot="spectrum-canvas"
  {...restProps}
></canvas>
