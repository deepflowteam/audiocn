<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type {
    FrameSource,
    VisualFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  import type { ElectricWaveformMode } from "./painter.js";

  export interface ElectricWaveformProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    source?: FrameSource<VisualFrame> | null;
    /**
     * `wave` draws a smooth wave shaped by the frequency bands. `scope` draws
     * the signal itself, like an oscilloscope. Default `wave`.
     */
    mode?: ElectricWaveformMode;
    /** Runs a pulse along the line, for connecting or thinking states. Default false. */
    loading?: boolean;
    /** How jagged and restless the line is, 0..1. Default 0.6. */
    intensity?: number;
    /** Forks of lightning branch off the peaks. Default true. */
    arcs?: boolean;
    /** Sparks fly off the peaks on sudden rises. Default true. */
    sparks?: boolean;
    /** Visual gain. Default 1. */
    sensitivity?: number;
    /** Line width in pixels. Default 3. */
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
  import {
    ELECTRIC_CANVAS_CLASS,
    ELECTRIC_GLOW_CLASS,
    clearElectricCanvas,
    fitElectricCanvases,
    readElectricColors,
  } from "$lib/registry/lib/electric.js";
  import type { ElectricCanvasSize } from "$lib/registry/lib/electric.js";
  import { cn } from "$lib/utils.js";

  import {
    COLOR_REFRESH_FRAMES,
    DEFAULT_INTENSITY,
    DEFAULT_LINE_WIDTH,
    REDUCED_MOTION_INTERVAL_MS,
    createElectricTrace,
    fadeEnds,
    paintGlow,
    paintMain,
  } from "./painter.js";
  import type { ElectricTraceGeometry, PaintInput } from "./painter.js";

  let {
    source,
    mode = "wave",
    loading = false,
    intensity = DEFAULT_INTENSITY,
    arcs = true,
    sparks = true,
    sensitivity = 1,
    lineWidth = DEFAULT_LINE_WIDTH,
    fadeEdges = true,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: ElectricWaveformProps = $props();

  const reducedMotion = useReducedMotion();
  const visible = useVisibility(() => ref);
  let glow = $state<HTMLCanvasElement | null>(null);
  let main = $state<HTMLCanvasElement | null>(null);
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
  // trace and reset its sparks, forks and loudness.
  const readStroke = () => ({ fade: fadeEdges, width: lineWidth });

  // The painter's dependencies, compared by value like React's dependency
  // list, so an unrelated prop change never rebuilds the trace.
  const traceKey = $derived(
    JSON.stringify({
      arcs,
      intensity,
      loading,
      mode,
      reduced: reducedMotion.current,
      sensitivity,
      sparks,
    })
  );

  $effect(() => {
    const settings = JSON.parse(traceKey) as {
      arcs: boolean;
      intensity: number;
      loading: boolean;
      mode: ElectricWaveformMode;
      reduced: boolean;
      sensitivity: number;
      sparks: boolean;
    };
    return untrack(() => {
      const root = ref;
      const mainCanvas = main;
      const glowCanvas = glow;
      const mainContext = mainCanvas?.getContext("2d");
      const glowContext = glowCanvas?.getContext("2d");
      if (!(root && mainCanvas && glowCanvas && mainContext && glowContext)) {
        return;
      }
      const { reduced } = settings;
      const strength = clamp(settings.intensity, 0, 1);
      const trace = createElectricTrace({
        arcs: settings.arcs,
        intensity: strength,
        loading: settings.loading,
        mode: settings.mode,
        reducedMotion: reduced,
        sensitivity: settings.sensitivity,
        sparks: settings.sparks,
      });
      let size: ElectricCanvasSize = {
        glowRatio: 1,
        height: 0,
        ratio: 1,
        width: 0,
      };
      let colors = readElectricColors(mainCanvas, glowCanvas);
      let framesSinceColor = 0;
      let lastPaintMs = 0;
      let active = false;

      const resize = () => {
        size = fitElectricCanvases(mainCanvas, glowCanvas);
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(mainCanvas);

      const tick = (nowMs: number) => {
        if (!visible.current || size.width === 0) {
          return;
        }
        framesSinceColor += 1;
        if (framesSinceColor >= COLOR_REFRESH_FRAMES) {
          framesSinceColor = 0;
          colors = readElectricColors(mainCanvas, glowCanvas);
        }
        if (reduced && nowMs - lastPaintMs < REDUCED_MOTION_INTERVAL_MS) {
          return;
        }
        lastPaintMs = nowMs;
        const stroke = readStroke();
        const geometry: ElectricTraceGeometry = {
          height: size.height,
          lineWidth: stroke.width,
          width: size.width,
        };
        const nextActive = trace.step(nowMs, latest, geometry);
        if (nextActive !== active) {
          active = nextActive;
          root.toggleAttribute("data-active", active);
        }
        const input: PaintInput = {
          colors,
          geometry,
          intensity: reduced ? 0 : strength,
          nowMs,
          trace,
        };
        clearElectricCanvas(glowContext, size, size.glowRatio);
        paintGlow(glowContext, input);
        clearElectricCanvas(mainContext, size, size.ratio);
        paintMain(mainContext, input);
        if (stroke.fade) {
          fadeEnds(glowContext, geometry);
          fadeEnds(mainContext, geometry);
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
  class={cn("relative h-24 w-full", className)}
  data-loading={loading ? "" : undefined}
  data-mode={mode}
  data-slot="electric-waveform"
  role="img"
  {...restProps}
>
  <canvas
    bind:this={glow}
    aria-hidden="true"
    class={ELECTRIC_GLOW_CLASS}
    data-slot="electric-waveform-glow"
  ></canvas>
  <canvas
    bind:this={main}
    aria-hidden="true"
    class={ELECTRIC_CANVAS_CLASS}
    data-slot="electric-waveform-canvas"
  ></canvas>
</div>
