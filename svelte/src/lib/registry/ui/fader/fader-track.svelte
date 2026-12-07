<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  /** `class` styles the track; every other prop goes to the control around it. */
  export type FaderTrackProps = WithElementRef<HTMLAttributes<HTMLDivElement>>;
</script>

<script lang="ts">
  import { Slider } from "bits-ui";

  import { cn } from "$lib/utils.js";

  import { POSITION_STEP, useFader } from "./context.js";
  import { createSliderPress } from "./slider-press.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: FaderTrackProps = $props();

  const fader = useFader("FaderTrack");
  const horizontal = $derived(fader.orientation === "horizontal");
  let track = $state<HTMLElement | null>(null);

  const press = createSliderPress({
    onDraggingChange: fader.setDragging,
    position: () => fader.position,
    track: () => track,
    vertical: () => !horizontal,
  });

  $effect(() => press.end);

  // bits-ui says the pointer moved; the press says where the thumb belongs.
  // Base UI commits a press only when it moved the thumb.
  const commit = () => {
    if (press.moved()) {
      fader.commit(fader.value);
    }
  };

  const follow = () => {
    const reading = press.read();
    if (reading) {
      fader.move(reading);
    }
  };
</script>

<Slider.Root
  bind:ref
  bind:value={() => fader.position, follow}
  disabled={fader.disabled}
  max={1}
  min={0}
  onValueCommit={commit}
  orientation={fader.orientation}
  step={POSITION_STEP}
  thumbPositioning="exact"
  type="single"
>
  {#snippet child({ props })}
    <div
      {...props}
      class={cn(
        "relative flex min-h-0 min-w-0 items-center",
        horizontal
          ? "h-(--fader-thumb-size) w-full px-[calc(var(--fader-thumb-size)/2)] before:absolute before:inset-x-0 before:-inset-y-1.5 pointer-coarse:before:-inset-y-3"
          : "h-full w-(--fader-thumb-size) flex-col py-[calc(var(--fader-thumb-size)/2)] before:absolute before:-inset-x-1.5 before:inset-y-0 pointer-coarse:before:-inset-x-3"
      )}
      data-dragging={fader.dragging ? "" : undefined}
      data-slot="fader-control"
      onpointerdowncapture={fader.disabled ? undefined : press.start}
      {...restProps}
    >
      <div
        bind:this={track}
        class={cn(
          "relative grow rounded-full bg-input/90",
          horizontal
            ? "h-(--fader-track-size) w-full"
            : "h-full w-(--fader-track-size)",
          className
        )}
        data-disabled={fader.disabled ? "" : undefined}
        data-dragging={fader.dragging ? "" : undefined}
        data-orientation={fader.orientation}
        data-slot="fader-track"
      >
        {@render children?.()}
      </div>
    </div>
  {/snippet}
</Slider.Root>
