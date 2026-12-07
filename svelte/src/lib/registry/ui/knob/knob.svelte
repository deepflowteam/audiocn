<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { AudioSize } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { createClickSound } from "$lib/registry/lib/audio/click.js";
  import type { ClickSound } from "$lib/registry/lib/audio/click.js";
  import type { WithElementRef } from "$lib/utils.js";

  import type { KnobChangeDetails } from "./context.js";

  export interface KnobProps extends WithElementRef<
    Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onchange">
  > {
    value?: number;
    defaultValue?: number;
    onValueChange?: (value: number, details: KnobChangeDetails) => void;
    onValueCommitted?: (value: number) => void;
    /** Default 0. */
    min?: number;
    /** Default 100. */
    max?: number;
    /** Default 1. */
    step?: number;
    /** Default 10. */
    largeStep?: number;
    /** Shift+drag, Shift+wheel and Alt+arrow. Default: `step / 10`. */
    fineStep?: number;
    /** Double-click or Alt+click restores this. Default `defaultValue` or `min`. */
    resetValue?: number;
    /** Where the arc starts; the centre for bipolar knobs. Default `min`. */
    origin?: number;
    /** Sweep in degrees. Default 270. */
    arc?: number;
    /** How dragging turns the knob. Default `vertical`. */
    dragDirection?: "vertical" | "horizontal" | "circular";
    /** Pixels of vertical or horizontal drag for the full range. Default 200. */
    sensitivity?: number;
    /** Default `linear`. */
    scale?: "linear" | "log";
    /** The wheel adjusts the value while focused. Default false. */
    allowWheel?: boolean;
    /**
     * Plays a soft click on each graduation: KnobScale's long ticks, or every
     * `largeStep` without a scale. Pass a `ClickSound` to replace the tick.
     * Default false.
     */
    clickSound?: boolean | ClickSound;
    format?: (value: number) => string;
    /** Reads a typed value. Default: the first number, with "k" as thousands. */
    parse?: (text: string) => number | null;
    size?: AudioSize;
    disabled?: boolean;
  }

  /** Shortest gap between clicks, so a fast turn ticks instead of buzzing. */
  const CLICK_INTERVAL_MS = 30;
  const knobClick = createClickSound();

  const soundFor = (clickSound: boolean | ClickSound): ClickSound | null => {
    if (clickSound === true) {
      return knobClick;
    }
    if (clickSound === false) {
      return null;
    }
    return clickSound;
  };
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { useProvidedAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";
  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { linearTaper, logTaper } from "$lib/registry/lib/audio/taper.js";
  import type { Taper } from "$lib/registry/lib/audio/types.js";
  import { cn } from "$lib/utils.js";

  import {
    FINE_FACTOR,
    knobVariants,
    parseKnobValue,
    reachesDetent,
    reachesMultiple,
    roundValue,
    setKnob,
    setKnobDial,
    widestValue,
  } from "./context.js";
  import KnobDial from "./knob-dial.svelte";
  import KnobPointer from "./knob-pointer.svelte";
  import KnobRange from "./knob-range.svelte";
  import KnobTrack from "./knob-track.svelte";

  const labelId = $props.id();

  let {
    value: valueProp,
    defaultValue,
    onValueChange,
    onValueCommitted,
    min = 0,
    max = 100,
    step = 1,
    largeStep = 10,
    fineStep,
    resetValue,
    origin,
    arc = 270,
    dragDirection = "vertical",
    sensitivity = 200,
    scale = "linear",
    allowWheel = false,
    clickSound = false,
    format = String,
    parse = parseKnobValue,
    size: sizeProp,
    disabled: disabledProp,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: KnobProps = $props();

  // Size and disabled, from props or the surrounding strip.
  const config = useAudioConfig();
  const disabled = $derived(disabledProp ?? config.disabled ?? false);
  const size = $derived(sizeProp ?? config.size ?? "default");

  const reset = $derived(resetValue ?? defaultValue ?? min);
  const taper: Taper = $derived(
    scale === "log" ? logTaper(min, max) : linearTaper(min, max)
  );

  // Clicks land on KnobScale's long ticks, or every largeStep without one.
  let detents = $state.raw<readonly number[] | null>(null);

  // Plays the click through the provided audio context, or the shared one,
  // which is only created when a click plays.
  const context = useProvidedAudioContext();

  const playClick = () => {
    soundFor(clickSound)?.play({ context, minIntervalMs: CLICK_INTERVAL_MS });
  };

  /** Whether a change between two values should click. */
  const clicksBetween = (from: number, to: number) => {
    if (clickSound === false) {
      return false;
    }
    if (detents) {
      return reachesDetent(
        detents,
        taper.toPosition(from),
        taper.toPosition(to)
      );
    }
    return reachesMultiple(from, to, min, largeStep);
  };

  // Controlled or uncontrolled value with change notifications.
  let uncontrolled = $state(
    untrack(() => clamp(defaultValue ?? reset, min, max))
  );
  const value = $derived(valueProp ?? uncontrolled);

  const change = (next: number, details: KnobChangeDetails) => {
    const previous = value;
    if (next === previous) {
      return;
    }
    if (valueProp === undefined) {
      uncontrolled = next;
    }
    onValueChange?.(next, details);
    if (clicksBetween(previous, next)) {
      playClick();
    }
  };

  const quantize = (next: number, increment: number) =>
    roundValue(
      clamp(min + Math.round((next - min) / increment) * increment, min, max)
    );

  const position = $derived(taper.toPosition(value));
  const originValue = $derived(clamp(origin ?? min, min, max));
  const originPosition = $derived(taper.toPosition(originValue));

  let editing = $state(false);

  const valueWidth = $derived(
    widestValue(format, taper, (next) => quantize(next, step))
  );

  setKnob({
    get arc() {
      return arc;
    },
    get disabled() {
      return disabled;
    },
    get editing() {
      return editing;
    },
    get format() {
      return format;
    },
    labelId,
    get originPosition() {
      return originPosition;
    },
    get parse() {
      return parse;
    },
    get position() {
      return position;
    },
    setEditing: (next) => {
      editing = next;
    },
    get value() {
      return value;
    },
    get valueWidth() {
      return valueWidth;
    },
  });

  setKnobDial({
    get allowWheel() {
      return allowWheel;
    },
    change,
    commit: (next: number) => onValueCommitted?.(next),
    get dragDirection() {
      return dragDirection;
    },
    get fineStep() {
      return fineStep ?? step * FINE_FACTOR;
    },
    get largeStep() {
      return largeStep;
    },
    get latest() {
      return value;
    },
    get max() {
      return max;
    },
    get min() {
      return min;
    },
    quantize,
    get resetValue() {
      return reset;
    },
    get sensitivity() {
      return sensitivity;
    },
    setDetents: (positions) => {
      detents = positions;
    },
    get step() {
      return step;
    },
    get taper() {
      return taper;
    },
  });
</script>

<div
  bind:this={ref}
  class={cn(knobVariants({ size }), className)}
  data-at-origin={value === originValue ? "" : undefined}
  data-disabled={disabled ? "" : undefined}
  data-size={size}
  data-slot="knob"
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <KnobDial>
      <KnobTrack />
      <KnobRange />
      <KnobPointer />
    </KnobDial>
  {/if}
</div>
