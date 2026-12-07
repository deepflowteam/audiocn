<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface VolumeControlSliderProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    /** Shift+arrow and Page Up/Down, in position. Default 10, Base UI's, which reaches the ends. */
    largeStep?: number;
  }
</script>

<script lang="ts">
  import { Slider } from "bits-ui";

  import { cn } from "$lib/utils.js";

  import { PERCENT, useVolumeControl } from "./context.js";
  import {
    createSliderPress,
    roundValueToStep,
    sliderKeyTarget,
  } from "./slider-press.js";

  let {
    largeStep = 10,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: VolumeControlSliderProps = $props();

  const control = useVolumeControl("VolumeControlSlider");
  const horizontal = $derived(control.orientation === "horizontal");
  const shown = $derived(control.muted ? 0 : control.position);

  let track = $state<HTMLElement | null>(null);
  let dragging = $state(false);
  // Whether the press in progress changed the volume, so there is one to commit.
  let pressed = false;

  const press = createSliderPress({
    onDraggingChange: (next) => {
      dragging = next;
      if (next) {
        pressed = false;
      }
    },
    position: () => shown,
    track: () => track,
    vertical: () => !horizontal,
  });

  $effect(() => press.end);

  // bits-ui says the pointer moved; the press says where the thumb belongs.
  const follow = () => {
    const reading = press.read();
    if (!reading) {
      return;
    }
    const next = roundValueToStep(reading.position, control.step, 0);
    if (next !== shown) {
      pressed = true;
      control.setPosition(next);
    }
  };

  const commitPress = () => {
    if (pressed) {
      control.commit();
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (control.disabled) {
      return;
    }
    const next = sliderKeyTarget(event, {
      largeStep,
      max: 1,
      min: 0,
      step: control.step,
      value: shown,
    });
    if (next === null) {
      return;
    }
    event.preventDefault();
    if (next !== shown) {
      control.setPosition(next);
      control.commit();
    }
  };

  // Base UI's placement: centred on the track, at the value along it.
  const thumbPlacement = $derived(
    horizontal
      ? `inset-inline-start: ${shown * PERCENT}%; top: 50%; translate: -50% -50%;`
      : `bottom: ${shown * PERCENT}%; left: 50%; translate: -50% 50%;`
  );
  const indicatorPlacement = $derived(
    horizontal
      ? `position: relative; height: inherit; inset-inline-start: 0; width: ${shown * PERCENT}%;`
      : `position: absolute; width: inherit; bottom: 0; height: ${shown * PERCENT}%;`
  );
</script>

<!-- Base UI's Slider.Root: a group around the control and its parts. -->
<div
  bind:this={ref}
  class={cn(
    "relative flex touch-none items-center select-none",
    horizontal ? "w-full min-w-20" : "h-24 flex-col",
    className
  )}
  data-disabled={control.disabled ? "" : undefined}
  data-dragging={dragging ? "" : undefined}
  data-orientation={control.orientation}
  data-slot="volume-control-slider"
  role="group"
  {...restProps}
>
  <Slider.Root
    bind:value={() => shown, follow}
    disabled={control.disabled}
    max={1}
    min={0}
    onValueCommit={commitPress}
    orientation={control.orientation}
    step={control.step}
    thumbPositioning="exact"
    type="single"
  >
    {#snippet child({ props })}
      <div
        {...props}
        class={cn(
          "relative flex items-center",
          horizontal
            ? "h-(--volume-thumb-size) w-full px-[calc(var(--volume-thumb-size)/2)] before:absolute before:inset-x-0 before:-inset-y-1.5 pointer-coarse:before:-inset-y-3"
            : "h-full w-(--volume-thumb-size) flex-col py-[calc(var(--volume-thumb-size)/2)] before:absolute before:-inset-x-1.5 before:inset-y-0 pointer-coarse:before:-inset-x-3"
        )}
        data-dragging={dragging ? "" : undefined}
        onpointerdowncapture={control.disabled ? undefined : press.start}
      >
        <div
          bind:this={track}
          class={cn(
            "relative grow rounded-full bg-input/90",
            horizontal
              ? "h-(--volume-track-size) w-full"
              : "h-full w-(--volume-track-size)"
          )}
          data-disabled={control.disabled ? "" : undefined}
          data-dragging={dragging ? "" : undefined}
          data-orientation={control.orientation}
          data-slot="volume-control-track"
        >
          <div
            class={cn(
              "rounded-full bg-primary",
              horizontal ? "h-full" : "w-full"
            )}
            data-disabled={control.disabled ? "" : undefined}
            data-dragging={dragging ? "" : undefined}
            data-orientation={control.orientation}
            data-slot="volume-control-range"
            style={indicatorPlacement}
          ></div>
          <Slider.Thumb index={0}>
            {#snippet child({ props: thumbProps })}
              <div
                {...thumbProps}
                aria-label="Volume"
                aria-valuetext={control.muted
                  ? "Muted"
                  : `${Math.round(control.volume * PERCENT)}%`}
                class="block size-(--volume-thumb-size) shrink-0 rounded-full bg-background shadow-sm ring-1 ring-foreground/15 outline-hidden transition-[box-shadow] hover:ring-4 hover:ring-ring/30 focus-visible:ring-4 focus-visible:ring-ring/40"
                data-dragging={dragging ? "" : undefined}
                data-index={0}
                data-slot="volume-control-thumb"
                onkeydown={handleKeyDown}
                style="position: absolute; {thumbPlacement}"
              ></div>
            {/snippet}
          </Slider.Thumb>
        </div>
      </div>
    {/snippet}
  </Slider.Root>
</div>
