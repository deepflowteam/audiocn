<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { AudioSize } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import type { TaperInput } from "$lib/registry/lib/audio/taper.js";
  import type { Orientation } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef } from "$lib/utils.js";

  import type { FaderChangeDetails } from "./context.js";

  export interface FaderProps extends WithElementRef<
    Omit<HTMLAttributes<HTMLDivElement>, "defaultValue">
  > {
    /** The value in dB. */
    value?: number;
    defaultValue?: number;
    onValueChange?: (value: number, details: FaderChangeDetails) => void;
    /** Fires when a drag ends, after keyboard input, and on reset. */
    onValueCommitted?: (value: number) => void;
    /** Bottom of the range in dB. Default −60. */
    min?: number;
    /** Top of the range in dB. Default +6. */
    max?: number;
    /** Arrow keys and drag resolution in dB. Default 0.5. */
    step?: number;
    /** Shift+arrow and Page Up/Down, in dB. Default 6. */
    largeStep?: number;
    /** Alt+arrow and Alt+drag resolution, in dB. Default 0.1. */
    fineStep?: number;
    /** Value restored by double-clicking the thumb. Default 0. */
    resetValue?: number;
    /** Position law. Default `linear`. */
    taper?: TaperInput;
    /** Where the range fill starts. Set 0 for a bipolar gain. Default `min`. */
    origin?: number;
    /** Values the thumb snaps to while dragging. Default `[0]`. */
    detents?: number[];
    /** The bottom position reports `-Infinity`. Default false. */
    silenceAtMin?: boolean;
    /** The mouse wheel adjusts the value while the fader is focused. Default false. */
    allowWheel?: boolean;
    orientation?: Orientation;
    /** `console` has a wide cap thumb. Default `default`. */
    variant?: "default" | "console";
    size?: AudioSize;
    /** Formats the value for `FaderValue` and assistive technology. */
    format?: (db: number) => string;
    disabled?: boolean;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { clamp, SILENCE_DB } from "$lib/registry/lib/audio/decibels.js";
  import { resolveTaper } from "$lib/registry/lib/audio/taper.js";
  import { cn } from "$lib/utils.js";

  import {
    DEFAULT_DETENTS,
    DEFAULT_MAX_DB,
    DEFAULT_MIN_DB,
    defaultFormat,
    DETENT_SNAP,
    faderVariants,
    incrementFor,
    roundValue,
    setFader,
  } from "./context.js";
  import FaderRange from "./fader-range.svelte";
  import FaderThumb from "./fader-thumb.svelte";
  import FaderTrack from "./fader-track.svelte";
  import type { SliderPressReading } from "./slider-press.js";

  let {
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    value: valueProp,
    defaultValue,
    onValueChange,
    onValueCommitted,
    min = DEFAULT_MIN_DB,
    max = DEFAULT_MAX_DB,
    step = 0.5,
    largeStep = 6,
    fineStep = 0.1,
    resetValue = 0,
    taper = "linear",
    origin,
    detents = DEFAULT_DETENTS,
    silenceAtMin = false,
    allowWheel = false,
    orientation: orientationProp,
    variant = "default",
    size: sizeProp,
    format = defaultFormat,
    disabled: disabledProp,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: FaderProps = $props();

  // Orientation, size and disabled, from props or the surrounding strip.
  const config = useAudioConfig();
  const disabled = $derived(disabledProp ?? config.disabled ?? false);
  const orientation = $derived(
    orientationProp ?? config.orientation ?? "horizontal"
  );
  const size = $derived(sizeProp ?? config.size ?? "default");

  // Controlled or uncontrolled value, with change and commit callbacks.
  let uncontrolled = $state(
    untrack(() => defaultValue ?? clamp(resetValue, min, max))
  );
  const value = $derived(valueProp ?? uncontrolled);

  const change = (db: number, details: FaderChangeDetails) => {
    if (db === value) {
      return;
    }
    if (valueProp === undefined) {
      uncontrolled = db;
    }
    onValueChange?.(db, details);
  };

  const commit = (db: number) => {
    onValueCommitted?.(db);
  };

  // Maps positions to dB and handles keyboard stepping.
  const taperFn = $derived(resolveTaper(taper, min, max));

  const toPosition = (db: number) =>
    db === SILENCE_DB ? 0 : taperFn.toPosition(db);

  const quantize = (db: number, increment: number) => {
    if (db === SILENCE_DB) {
      return silenceAtMin ? SILENCE_DB : min;
    }
    const stepped = min + Math.round((db - min) / increment) * increment;
    return roundValue(clamp(stepped, min, max));
  };

  const fromPosition = (position: number, fine: boolean) => {
    if (silenceAtMin && position <= 0) {
      return SILENCE_DB;
    }
    for (const detent of detents) {
      if (Math.abs(position - toPosition(detent)) < DETENT_SNAP) {
        return detent;
      }
    }
    return quantize(taperFn.toValue(position), fine ? fineStep : step);
  };

  const nudge = (direction: number, increment: number) => {
    const current = value;
    if (current === SILENCE_DB) {
      return direction > 0 ? min : SILENCE_DB;
    }
    if (silenceAtMin && direction < 0 && current <= min) {
      return SILENCE_DB;
    }
    return quantize(current + direction * increment, Math.min(increment, step));
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const increment = incrementFor(event, step, fineStep, largeStep);
    const targets: Record<string, () => number> = {
      ArrowDown: () => nudge(-1, increment),
      ArrowLeft: () => nudge(-1, increment),
      ArrowRight: () => nudge(1, increment),
      ArrowUp: () => nudge(1, increment),
      End: () => max,
      Home: () => (silenceAtMin ? SILENCE_DB : min),
      PageDown: () => nudge(-1, largeStep),
      PageUp: () => nudge(1, largeStep),
    };
    const target = targets[event.key];
    if (!target) {
      return;
    }
    event.preventDefault();
    const next = target();
    change(next, { event, reason: "keyboard" });
    commit(next);
  };

  const move = ({ event, position, reason }: SliderPressReading) => {
    change(fromPosition(position, event.altKey), { event, reason });
  };

  // Mouse-wheel adjustment while focused, with a non-passive listener.
  $effect(() => {
    const root = ref;
    if (!(root && allowWheel)) {
      return;
    }
    const listener = (event: WheelEvent) => {
      const focused = root.contains(document.activeElement);
      if (disabled || !focused || event.deltaY === 0) {
        return;
      }
      event.preventDefault();
      const next = nudge(
        event.deltaY < 0 ? 1 : -1,
        event.altKey ? fineStep : step
      );
      change(next, { event, reason: "wheel" });
      commit(next);
    };
    root.addEventListener("wheel", listener, { passive: false });
    return () => {
      root.removeEventListener("wheel", listener);
    };
  });

  const position = $derived(toPosition(value));
  const originPosition = $derived(toPosition(clamp(origin ?? min, min, max)));

  let labelId = $state<string>();
  let dragging = $state(false);

  setFader({
    get ariaLabel() {
      return ariaLabel ?? undefined;
    },
    get ariaLabelledBy() {
      return ariaLabelledBy ?? undefined;
    },
    change,
    commit,
    get disabled() {
      return disabled;
    },
    get dragging() {
      return dragging;
    },
    get format() {
      return format;
    },
    handleKeyDown,
    get labelId() {
      return labelId;
    },
    get max() {
      return max;
    },
    get min() {
      return min;
    },
    move,
    get orientation() {
      return orientation;
    },
    get originPosition() {
      return originPosition;
    },
    get position() {
      return position;
    },
    get resetValue() {
      return resetValue;
    },
    setDragging: (next) => {
      dragging = next;
    },
    setLabelId: (id) => {
      labelId = id;
    },
    get size() {
      return size;
    },
    get taper() {
      return taperFn;
    },
    get value() {
      return value;
    },
    get variant() {
      return variant;
    },
  });
</script>

<!-- Base UI's Slider.Root: a labelled group around the control and its parts. -->
<div
  bind:this={ref}
  aria-labelledby={labelId}
  class={cn(faderVariants({ orientation, size }), className)}
  data-at-detent={detents.includes(value) ? "" : undefined}
  data-disabled={disabled ? "" : undefined}
  data-dragging={dragging ? "" : undefined}
  data-orientation={orientation}
  data-silent={value === SILENCE_DB ? "" : undefined}
  data-size={size}
  data-slot="fader"
  data-variant={variant}
  role="group"
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <FaderTrack>
      <FaderRange />
      <FaderThumb />
    </FaderTrack>
  {/if}
</div>
