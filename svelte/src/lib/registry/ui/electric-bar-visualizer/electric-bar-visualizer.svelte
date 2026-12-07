<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { BarIdle } from "$lib/registry/lib/audio/bar-levels.js";
  import type {
    FrameSource,
    Orientation,
    VisualFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  import type { Align } from "./painter.js";

  export interface ElectricBarVisualizerProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    /** A visual source; the bars follow its frequency bands. */
    source?: FrameSource<VisualFrame> | null;
    /** Levels, 0..1, for declarative use. */
    levels?: ArrayLike<number>;
    /** Number of bars. Bands are resampled to fit. Default 16. */
    barCount?: number;
    /** Where bars grow from. Default `center`. */
    align?: Align;
    /** Symmetric around the middle bar. Default false. */
    mirrored?: boolean;
    /** Resting bar size, 0..1. Default 0.08. */
    minLevel?: number;
    /** What the bars do with no signal. Default `static`. */
    idle?: BarIdle;
    /** Runs an arc along the bars, for connecting or thinking states. Default false. */
    loading?: boolean;
    orientation?: Orientation;
    /** How jagged and restless the filaments are, 0..1. Default 0.6. */
    intensity?: number;
    /** Arcs jump between loud neighbouring bars. Default true. */
    arcs?: boolean;
    /** Sparks fly off the tips on sudden rises. Default true. */
    sparks?: boolean;
    /** Widest bar in pixels. Default 6. */
    barWidth?: number;
    /** Gap between bars in pixels. Default 4. */
    barGap?: number;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { useReducedMotion } from "$lib/registry/hooks/use-reduced-motion.svelte.js";
  import { useVisibility } from "$lib/registry/hooks/use-visibility.svelte.js";
  import { createBarLevels } from "$lib/registry/lib/audio/bar-levels.js";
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
    DEFAULT_BAR_COUNT,
    DEFAULT_BAR_GAP,
    DEFAULT_BAR_WIDTH,
    DEFAULT_INTENSITY,
    DEFAULT_MIN_LEVEL,
    REDUCED_MOTION_INTERVAL_MS,
    createElectricScene,
    layoutElectricBars,
    paintGlow,
    paintMain,
  } from "./painter.js";
  import type { PaintInput } from "./painter.js";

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
    intensity = DEFAULT_INTENSITY,
    arcs = true,
    sparks = true,
    barWidth = DEFAULT_BAR_WIDTH,
    barGap = DEFAULT_BAR_GAP,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: ElectricBarVisualizerProps = $props();

  const config = useAudioConfig();
  const orientation = $derived(
    orientationProp ?? config.orientation ?? "horizontal"
  );
  const reducedMotion = useReducedMotion();
  const visible = useVisibility(() => ref);
  let glow = $state<HTMLCanvasElement | null>(null);
  let main = $state<HTMLCanvasElement | null>(null);
  let input: ArrayLike<number> | null = null;

  /** Paint levels (0..1) directly. They are resampled to the bar count. */
  export const paint = (next: ArrayLike<number>) => {
    input = next;
  };

  useFrameSource(
    () => source,
    (frame) => {
      input = frame.bands;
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
        input = next;
        hadLevels = true;
      } else if (hadLevels) {
        input = null;
        hadLevels = false;
      }
    });
  });

  // The painter's dependencies, compared by value like React's dependency
  // list, so an unrelated prop change never rebuilds the scene.
  const sceneKey = $derived(
    JSON.stringify({
      align,
      arcs,
      barCount,
      barGap,
      barWidth,
      idle,
      intensity,
      loading,
      minLevel,
      mirrored,
      orientation,
      reduced: reducedMotion.current,
      sparks,
    })
  );

  $effect(() => {
    const settings = JSON.parse(sceneKey) as {
      align: Align;
      arcs: boolean;
      barCount: number;
      barGap: number;
      barWidth: number;
      idle: BarIdle;
      intensity: number;
      loading: boolean;
      minLevel: number;
      mirrored: boolean;
      orientation: Orientation;
      reduced: boolean;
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
      const geometry = {
        align: settings.align,
        barCount: settings.barCount,
        barGap: settings.barGap,
        barWidth: settings.barWidth,
        orientation: settings.orientation,
      };
      const barLevels = createBarLevels({
        barCount: settings.barCount,
        idle: settings.idle,
        loading: settings.loading,
        minLevel: settings.minLevel,
        mirrored: settings.mirrored,
        reducedMotion: reduced,
      });
      const scene = createElectricScene({
        arcs: settings.arcs,
        barCount: settings.barCount,
        intensity: strength,
        loading: settings.loading,
        reducedMotion: reduced,
        sparks: settings.sparks,
      });
      let size: ElectricCanvasSize = {
        glowRatio: 1,
        height: 0,
        ratio: 1,
        width: 0,
      };
      let layout = layoutElectricBars(0, 0, geometry);
      let colors = readElectricColors(mainCanvas, glowCanvas);
      let framesSinceColor = 0;
      let lastPaintMs = 0;
      let active = false;

      const resize = () => {
        size = fitElectricCanvases(mainCanvas, glowCanvas);
        layout = layoutElectricBars(size.width, size.height, geometry);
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
        const nextActive = barLevels.step(nowMs, input);
        if (nextActive !== active) {
          active = nextActive;
          root.toggleAttribute("data-active", active);
        }
        scene.step(nowMs, barLevels.levels, layout);
        const paintInput: PaintInput = {
          colors,
          intensity: reduced ? 0 : strength,
          layout,
          levels: barLevels.levels,
          nowMs,
          scene,
        };
        clearElectricCanvas(glowContext, size, size.glowRatio);
        paintGlow(glowContext, paintInput);
        clearElectricCanvas(mainContext, size, size.ratio);
        paintMain(mainContext, paintInput);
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
  aria-label="Audio visualizer"
  class={cn(
    "relative",
    orientation === "horizontal" ? "h-16 w-full" : "h-full w-16",
    className
  )}
  data-align={align}
  data-loading={loading ? "" : undefined}
  data-orientation={orientation}
  data-slot="electric-bar-visualizer"
  role="img"
  {...restProps}
>
  <canvas
    bind:this={glow}
    aria-hidden="true"
    class={ELECTRIC_GLOW_CLASS}
    data-slot="electric-bar-visualizer-glow"
  ></canvas>
  <canvas
    bind:this={main}
    aria-hidden="true"
    class={ELECTRIC_CANVAS_CLASS}
    data-slot="electric-bar-visualizer-canvas"
  ></canvas>
</div>
