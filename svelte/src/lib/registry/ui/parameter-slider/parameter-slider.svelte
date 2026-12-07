<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  import type { ParameterChangeDetails, ParameterMark } from "./context.js";

  export interface ParameterSliderProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    value?: number;
    defaultValue?: number;
    onValueChange?: (value: number, details: ParameterChangeDetails) => void;
    /** Fires when a drag ends, after keyboard input, typing and reset. */
    onValueCommitted?: (value: number) => void;
    /** Default 0. */
    min?: number;
    /** Default 100. */
    max?: number;
    /** Default 1. */
    step?: number;
    /** Shift+arrow and Page Up/Down. Default 10. */
    largeStep?: number;
    /** Suffix such as "ms", "dB" or "Hz". */
    unit?: string;
    /** Digits after the decimal point. Default: from `step`. */
    decimals?: number;
    /** `log` suits frequency and time. Default `linear`. */
    scale?: "linear" | "log";
    /** Where the fill starts; the middle of a bipolar range. Default `min`. */
    origin?: number;
    /** Value restored by reset and double-click. Default `defaultValue` or `min`. */
    resetValue?: number;
    marks?: ParameterMark[];
    format?: (value: number) => string;
    disabled?: boolean;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { linearTaper, logTaper } from "$lib/registry/lib/audio/taper.js";
  import { cn } from "$lib/utils.js";

  import { decimalsOf, quantizeValue, setParameterSlider } from "./context.js";

  const uid = $props.id();

  let {
    value: valueProp,
    defaultValue,
    onValueChange,
    onValueCommitted,
    min = 0,
    max = 100,
    step = 1,
    largeStep = 10,
    unit,
    decimals: decimalsProp,
    scale = "linear",
    origin,
    resetValue: resetValueProp,
    marks,
    format: formatProp,
    disabled: disabledProp,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: ParameterSliderProps = $props();

  const config = useAudioConfig();
  const disabled = $derived(disabledProp ?? config.disabled ?? false);
  const resetValue = $derived(resetValueProp ?? defaultValue ?? min);
  let uncontrolled = $state(
    untrack(() => clamp(defaultValue ?? resetValue, min, max))
  );
  // A controlled value is the parent's: a change it rejects leaves this one,
  // so the next step starts from what the parent says.
  const value = $derived(valueProp ?? uncontrolled);
  const decimals = $derived(decimalsProp ?? decimalsOf(step));
  const labelId = `${uid}-label`;
  const descriptionId = `${uid}-description`;

  const taper = $derived(
    scale === "log" ? logTaper(min, max) : linearTaper(min, max)
  );

  const format = (next: number) => {
    if (formatProp) {
      return formatProp(next);
    }
    const text = next.toFixed(decimals);
    return unit ? `${text} ${unit}` : text;
  };

  const change = (next: number, details: ParameterChangeDetails) => {
    if (next === value) {
      return;
    }
    if (valueProp === undefined) {
      uncontrolled = next;
    }
    onValueChange?.(next, details);
  };

  const commit = (next: number) => {
    onValueCommitted?.(next);
  };

  const commitLatest = () => {
    onValueCommitted?.(value);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const increment = event.shiftKey ? largeStep : step;
    const current = value;
    let next: number | null = null;
    switch (event.key) {
      case "ArrowUp":
      case "ArrowRight": {
        next = current + increment;
        break;
      }
      case "ArrowDown":
      case "ArrowLeft": {
        next = current - increment;
        break;
      }
      case "PageUp": {
        next = current + largeStep;
        break;
      }
      case "PageDown": {
        next = current - largeStep;
        break;
      }
      case "Home": {
        next = min;
        break;
      }
      case "End": {
        next = max;
        break;
      }
      default: {
        break;
      }
    }
    if (next === null) {
      return;
    }
    event.preventDefault();
    const quantized = quantizeValue(next, min, max, step);
    change(quantized, { event, reason: "keyboard" });
    commit(quantized);
  };

  const position = $derived(taper.toPosition(value));
  const originPosition = $derived(
    taper.toPosition(clamp(origin ?? min, min, max))
  );

  setParameterSlider({
    change,
    commit,
    commitLatest,
    get decimals() {
      return decimals;
    },
    descriptionId,
    get disabled() {
      return disabled;
    },
    format,
    handleKeyDown,
    labelId,
    get largeStep() {
      return largeStep;
    },
    get marks() {
      return marks;
    },
    get max() {
      return max;
    },
    get min() {
      return min;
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
    get step() {
      return step;
    },
    get taper() {
      return taper;
    },
    get unit() {
      return unit;
    },
    get value() {
      return value;
    },
  });
</script>

<div
  bind:this={ref}
  aria-labelledby={labelId}
  class={cn(
    "group/parameter-slider flex w-full flex-col gap-2 data-disabled:opacity-50",
    className
  )}
  data-disabled={disabled ? "" : undefined}
  data-modified={value === resetValue ? undefined : ""}
  data-slot="parameter-slider"
  role="group"
  {...restProps}
>
  {@render children?.()}
</div>
