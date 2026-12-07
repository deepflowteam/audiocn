<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface AudioPlayerSeekProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    /** Seconds per arrow key. Default 5. */
    step?: number;
    /** Seconds per Shift+arrow. Default 15. */
    largeStep?: number;
    /** Default: disabled while the duration is unknown. */
    disabled?: boolean;
  }
</script>

<script lang="ts">
  import { Slider } from "bits-ui";
  import { untrack } from "svelte";

  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { formatTime } from "$lib/registry/lib/audio/time.js";
  import { cn } from "$lib/utils.js";

  import { SEEK_LARGE_STEP, SEEK_STEP, useAudioPlayerPart } from "./context.js";
  import {
    createSliderPress,
    roundValueToStep,
    sliderKeyTarget,
  } from "./slider-press.js";

  /** The slider's own resolution, in seconds. */
  const SLIDER_STEP = 0.01;
  const PERCENT = 100;

  let {
    step = SEEK_STEP,
    largeStep = SEEK_LARGE_STEP,
    disabled: disabledProp,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: AudioPlayerSeekProps = $props();

  const context = useAudioPlayerPart("AudioPlayerSeek");
  const player = $derived(context.player);
  let time = $state(untrack(() => player.currentTime));
  let dragValue = $state<number | null>(null);
  const duration = $derived(player.duration || 0);
  const max = $derived(Math.max(duration, 0.001));
  const disabled = $derived(disabledProp ?? duration === 0);

  useFrameSource(
    () => player.time,
    (next) => {
      if (dragValue === null) {
        time = next;
      }
    }
  );

  const value = $derived(dragValue ?? time);
  const shown = $derived(clamp(value, 0, max));
  const position = $derived(shown / max);
  const bufferedPercent = $derived(
    duration > 0 ? clamp(player.buffered / duration, 0, 1) * PERCENT : 0
  );

  let track = $state<HTMLElement | null>(null);
  let dragging = $state(false);

  const press = createSliderPress({
    onDraggingChange: (next) => {
      dragging = next;
    },
    position: () => position,
    track: () => track,
    vertical: () => false,
  });

  $effect(() => press.end);

  const commit = (next: number) => {
    player.seek(next);
    time = next;
    dragValue = null;
  };

  // bits-ui says the pointer moved; the press says where the thumb belongs.
  const follow = () => {
    const reading = press.read();
    if (!reading) {
      return;
    }
    const next = roundValueToStep(reading.position * max, SLIDER_STEP, 0);
    if (next !== shown) {
      dragValue = next;
    }
  };

  const commitPress = () => {
    if (dragValue !== null) {
      commit(dragValue);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (disabled) {
      return;
    }
    // Arrows seek by `step` and `largeStep`, from the time shown.
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const amount = event.shiftKey ? largeStep : step;
      player.seek(value + (event.key === "ArrowRight" ? amount : -amount));
      return;
    }
    // The rest is Base UI's slider: Up/Down by 0.01 s, Page Up/Down by
    // `largeStep`, Home and End to the ends.
    const next = sliderKeyTarget(event, {
      largeStep,
      max,
      min: 0,
      step: SLIDER_STEP,
      value: shown,
    });
    if (next === null) {
      return;
    }
    event.preventDefault();
    if (next !== shown) {
      commit(next);
    }
  };

  // Base UI's placement: centred on the track, at the value along it.
  const thumbPlacement = $derived(
    `inset-inline-start: ${position * PERCENT}%; top: 50%; translate: -50% -50%;`
  );
  const indicatorPlacement = $derived(
    `position: relative; height: inherit; inset-inline-start: 0; width: ${position * PERCENT}%;`
  );
</script>

<!-- Base UI's Slider.Root: a group around the control and its parts. -->
<div
  bind:this={ref}
  class={cn(
    "relative flex min-w-24 flex-1 touch-none items-center select-none",
    className
  )}
  data-disabled={disabled ? "" : undefined}
  data-dragging={dragging ? "" : undefined}
  data-orientation="horizontal"
  data-slot="audio-player-seek"
  role="group"
  {...restProps}
>
  <Slider.Root
    bind:value={() => shown, follow}
    {disabled}
    {max}
    min={0}
    onValueCommit={commitPress}
    orientation="horizontal"
    step={SLIDER_STEP}
    thumbPositioning="exact"
    type="single"
  >
    {#snippet child({ props })}
      <div
        {...props}
        class="relative flex h-4 w-full items-center px-1.5 before:absolute before:inset-x-0 before:-inset-y-1.5 pointer-coarse:before:-inset-y-3"
        data-dragging={dragging ? "" : undefined}
        onpointerdowncapture={disabled ? undefined : press.start}
      >
        <div
          bind:this={track}
          class="relative h-1 w-full grow rounded-full bg-input/90"
          data-disabled={disabled ? "" : undefined}
          data-dragging={dragging ? "" : undefined}
          data-orientation="horizontal"
          data-slot="audio-player-seek-track"
        >
          <div
            class="absolute inset-y-0 left-0 w-(--buffered) rounded-full bg-muted-foreground/25"
            data-slot="audio-player-seek-buffered"
            style="--buffered: {bufferedPercent}%"
          ></div>
          <div
            class="rounded-full bg-primary"
            data-disabled={disabled ? "" : undefined}
            data-dragging={dragging ? "" : undefined}
            data-orientation="horizontal"
            data-slot="audio-player-seek-range"
            style={indicatorPlacement}
          ></div>
          <Slider.Thumb index={0}>
            {#snippet child({ props: thumbProps })}
              <div
                {...thumbProps}
                aria-label="Seek"
                aria-valuetext={`${formatTime(value)} of ${formatTime(duration)}`}
                class="block size-3 shrink-0 rounded-full bg-background shadow-sm ring-1 ring-foreground/15 outline-hidden transition-[box-shadow] hover:ring-4 hover:ring-ring/30 focus-visible:ring-4 focus-visible:ring-ring/40"
                data-dragging={dragging ? "" : undefined}
                data-index={0}
                data-slot="audio-player-seek-thumb"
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
