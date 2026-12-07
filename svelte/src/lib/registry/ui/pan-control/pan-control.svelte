<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { AudioSize } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface PanControlProps extends WithElementRef<
    WithoutChildren<Omit<HTMLAttributes<HTMLDivElement>, "defaultValue">>
  > {
    /** −1 (left) to 1 (right). */
    value?: number;
    /** Default 0. */
    defaultValue?: number;
    onValueChange?: (value: number) => void;
    onValueCommitted?: (value: number) => void;
    /** Default 0.05. */
    step?: number;
    /** Shift+arrow and Page Up/Down. Default 0.25. */
    largeStep?: number;
    /** Snap to the centre while dragging near it. Default true. */
    detent?: boolean;
    /** Default: "L30", "C", "R30". */
    format?: (value: number) => string;
    size?: AudioSize;
    disabled?: boolean;
  }
</script>

<script lang="ts">
  import { Slider } from "bits-ui";
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { cn } from "$lib/utils.js";

  import { describePan, formatPan, panControlVariants } from "./format.js";
  import {
    createSliderPress,
    roundValueToStep,
    sliderKeyTarget,
  } from "./slider-press.js";

  const PERCENT = 100;
  const DETENT_RANGE = 0.08;
  const MIN = -1;
  const MAX = 1;

  let {
    value: valueProp,
    defaultValue = 0,
    onValueChange,
    onValueCommitted,
    step = 0.05,
    largeStep = 0.25,
    detent = true,
    format = formatPan,
    size: sizeProp,
    disabled: disabledProp,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: PanControlProps = $props();

  const config = useAudioConfig();
  const size = $derived(sizeProp ?? config.size ?? "default");
  const disabled = $derived(disabledProp ?? config.disabled ?? false);
  let uncontrolled = $state(untrack(() => clamp(defaultValue, MIN, MAX)));
  const value = $derived(valueProp ?? uncontrolled);

  const setValue = (next: number) => {
    if (valueProp === undefined) {
      uncontrolled = next;
    }
    onValueChange?.(next);
  };

  const snapped = (next: number) =>
    detent && Math.abs(next) < DETENT_RANGE ? 0 : next;

  const start = $derived(Math.min(0, value));
  const end = $derived(Math.max(0, value));

  let track = $state<HTMLElement | null>(null);
  let dragging = $state(false);
  // The last value a press asked for, before the detent; null when it asked for none.
  let pressed: number | null = null;

  const press = createSliderPress({
    onDraggingChange: (next) => {
      dragging = next;
      if (next) {
        pressed = null;
      }
    },
    position: () => (value - MIN) / (MAX - MIN),
    track: () => track,
    vertical: () => false,
  });

  $effect(() => press.end);

  // bits-ui says the pointer moved; the press says where the thumb belongs.
  const follow = () => {
    const reading = press.read();
    if (!reading) {
      return;
    }
    const next = roundValueToStep(
      MIN + reading.position * (MAX - MIN),
      step,
      MIN
    );
    if (next === value) {
      return;
    }
    pressed = next;
    setValue(reading.reason === "drag" ? snapped(next) : next);
  };

  const commitPress = () => {
    if (pressed !== null) {
      onValueCommitted?.(snapped(pressed));
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (disabled) {
      return;
    }
    const next = sliderKeyTarget(event, {
      largeStep,
      max: MAX,
      min: MIN,
      step,
      value,
    });
    if (next === null) {
      return;
    }
    event.preventDefault();
    if (next === value) {
      return;
    }
    setValue(next);
    onValueCommitted?.(snapped(next));
  };
</script>

<!-- Base UI's Slider.Root: a group around the control and its parts. -->
<div
  bind:this={ref}
  class={cn(panControlVariants({ size }), className)}
  data-centered={value === 0 ? "" : undefined}
  data-disabled={disabled ? "" : undefined}
  data-dragging={dragging ? "" : undefined}
  data-orientation="horizontal"
  data-size={size}
  data-slot="pan-control"
  role="group"
  {...restProps}
>
  <Slider.Root
    bind:value={() => value, follow}
    {disabled}
    max={MAX}
    min={MIN}
    onValueCommit={commitPress}
    {step}
    thumbPositioning="exact"
    type="single"
  >
    {#snippet child({ props })}
      <div
        {...props}
        class="relative flex h-(--pan-thumb-size) w-full items-center px-[calc(var(--pan-thumb-size)/2)] before:absolute before:inset-x-0 before:-inset-y-1.5 pointer-coarse:before:-inset-y-3"
        data-dragging={dragging ? "" : undefined}
        onpointerdowncapture={disabled ? undefined : press.start}
      >
        <div
          bind:this={track}
          class="relative h-(--pan-track-size) w-full grow rounded-full bg-input/90"
          data-disabled={disabled ? "" : undefined}
          data-dragging={dragging ? "" : undefined}
          data-orientation="horizontal"
          data-slot="pan-control-track"
        >
          <span
            aria-hidden="true"
            class="absolute top-1/2 left-1/2 h-[calc(var(--pan-track-size)*3)] w-px -translate-x-1/2 -translate-y-1/2 bg-border"
            data-slot="pan-control-center"
          ></span>
          <div
            class="absolute inset-y-0 left-(--pan-range-start) w-(--pan-range-size) rounded-full bg-primary"
            data-slot="pan-control-range"
            style="--pan-range-size: {((end - start) / 2) *
              PERCENT}%; --pan-range-start: {((start + 1) / 2) * PERCENT}%;"
          ></div>
          <Slider.Thumb index={0}>
            {#snippet child({ props: thumbProps })}
              <div
                {...thumbProps}
                aria-label="Pan"
                aria-valuetext={describePan(value)}
                class="block size-(--pan-thumb-size) shrink-0 rounded-full bg-background shadow-sm ring-1 ring-foreground/15 outline-hidden transition-[box-shadow] hover:ring-4 hover:ring-ring/30 focus-visible:ring-4 focus-visible:ring-ring/40 data-dragging:ring-4 data-dragging:ring-ring/30"
                data-dragging={dragging ? "" : undefined}
                data-index={0}
                data-slot="pan-control-thumb"
                ondblclick={() => {
                  setValue(0);
                  onValueCommitted?.(0);
                }}
                onkeydown={handleKeyDown}
                style="position: absolute; inset-inline-start: {((value - MIN) /
                  (MAX - MIN)) *
                  PERCENT}%; top: 50%; translate: -50% -50%;"
              ></div>
            {/snippet}
          </Slider.Thumb>
        </div>
      </div>
    {/snippet}
  </Slider.Root>
  <span class="sr-only">{format(value)}</span>
</div>
