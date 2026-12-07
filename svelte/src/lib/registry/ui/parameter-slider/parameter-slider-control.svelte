<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type ParameterSliderControlProps = WithElementRef<
    Omit<HTMLAttributes<HTMLDivElement>, "children">
  >;
</script>

<script lang="ts">
  import { Slider as SliderPrimitive } from "bits-ui";

  import { cn } from "$lib/utils.js";

  import {
    POSITION_STEP,
    quantizeValue,
    useParameterSlider,
  } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: ParameterSliderControlProps = $props();

  const slider = useParameterSlider("ParameterSliderControl");

  const start = $derived(
    Math.min(slider.originPosition, slider.position) * 100
  );
  const end = $derived(Math.max(slider.originPosition, slider.position) * 100);

  // bits-ui writes the position back in two cases: while a pointer drags, and
  // when it snaps a position it was given onto its own steps. Only the drag
  // is a change; the snap would undo keyboard and typed values that fall
  // between two steps of the track.
  let pressed = false;

  const release = () => {
    pressed = false;
  };

  const press = (event: PointerEvent) => {
    if (event.button !== 0 || slider.disabled) {
      return;
    }
    pressed = true;
    const options = { capture: true, once: true };
    window.addEventListener("pointerup", release, options);
    window.addEventListener("pointercancel", release, options);
  };

  const setPosition = (position: number) => {
    if (!pressed) {
      return;
    }
    slider.change(
      quantizeValue(
        slider.taper.toValue(position),
        slider.min,
        slider.max,
        slider.step
      ),
      { reason: "drag" }
    );
  };

  const reset = () => {
    slider.change(slider.resetValue, { reason: "reset" });
    slider.commit(slider.resetValue);
  };
</script>

<!-- The padding sits on the root, and bits-ui's root is the control inside
     it: bits-ui maps the pointer over its root's box, which has to be as wide
     as the track for the thumb to stay under the pointer. -->
<div
  bind:this={ref}
  class={cn(
    "relative flex w-full touch-none items-center px-2 select-none",
    className
  )}
  data-disabled={slider.disabled ? "" : undefined}
  data-slot="parameter-slider-control"
  {...restProps}
>
  <SliderPrimitive.Root
    bind:value={() => slider.position, setPosition}
    class="relative flex h-4 w-full items-center before:absolute before:-inset-x-2 before:-inset-y-1.5 pointer-coarse:before:-inset-y-3"
    disabled={slider.disabled}
    max={1}
    min={0}
    onValueCommit={slider.commitLatest}
    step={POSITION_STEP}
    thumbPositioning="exact"
    type="single"
  >
    {#snippet child({ props })}
      <!-- touch-action stays `none`, as upstream: bits-ui's `pan-y` lets a
           scroll cancel the pointer mid-drag. -->
      <div {...props} style:touch-action="none" onpointerdowncapture={press}>
        <div
          class="relative h-1 w-full grow rounded-full bg-input/90"
          data-slot="parameter-slider-track"
        >
          <div
            class="absolute inset-y-0 left-(--parameter-range-start) w-(--parameter-range-size) rounded-full bg-primary"
            data-slot="parameter-slider-range"
            style="--parameter-range-size: {end -
              start}%; --parameter-range-start: {start}%"
          ></div>
          <SliderPrimitive.Thumb
            aria-describedby={slider.descriptionId}
            aria-labelledby={slider.labelId}
            aria-valuetext={slider.format(slider.value)}
            class="top-1/2 -mt-2 block size-4 shrink-0 rounded-full bg-background shadow-sm ring-1 ring-foreground/15 outline-hidden transition-[box-shadow] hover:ring-4 hover:ring-ring/30 focus-visible:ring-4 focus-visible:ring-ring/40 data-dragging:ring-4 data-dragging:ring-ring/30"
            data-slot="parameter-slider-thumb"
            index={0}
            ondblclick={reset}
            onkeydown={slider.handleKeyDown}
          >
            {#snippet child({ props: thumbProps, active })}
              <div
                {...thumbProps}
                data-dragging={active ? "" : undefined}
              ></div>
            {/snippet}
          </SliderPrimitive.Thumb>
        </div>
      </div>
    {/snippet}
  </SliderPrimitive.Root>
</div>
