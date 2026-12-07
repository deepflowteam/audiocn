<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { AudioSize } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import type { Orientation } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef } from "$lib/utils.js";

  export interface VolumeControlProps extends WithElementRef<
    Omit<HTMLAttributes<HTMLDivElement>, "defaultValue">
  > {
    /** Volume, 0..1, like `HTMLMediaElement.volume`. */
    value?: number;
    /** Default 1. */
    defaultValue?: number;
    onValueChange?: (value: number) => void;
    onValueCommitted?: (value: number) => void;
    muted?: boolean;
    defaultMuted?: boolean;
    onMutedChange?: (muted: boolean) => void;
    /** Slider step, in position. Default 0.05. */
    step?: number;
    /** How slider position maps to volume. Default `perceptual`. */
    curve?: "linear" | "perceptual";
    orientation?: Orientation;
    size?: AudioSize;
    disabled?: boolean;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { cn } from "$lib/utils.js";

  import { curves, levelFor, setVolumeControl } from "./context.js";
  import VolumeControlMute from "./volume-control-mute.svelte";
  import VolumeControlSlider from "./volume-control-slider.svelte";

  let {
    value: valueProp,
    defaultValue = 1,
    onValueChange,
    onValueCommitted,
    muted: mutedProp,
    defaultMuted = false,
    onMutedChange,
    step = 0.05,
    curve = "perceptual",
    orientation = "horizontal",
    size: sizeProp,
    disabled: disabledProp,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: VolumeControlProps = $props();

  const config = useAudioConfig();
  const size = $derived(sizeProp ?? config.size ?? "default");
  const disabled = $derived(disabledProp ?? config.disabled ?? false);
  let uncontrolledVolume = $state(untrack(() => clamp(defaultValue, 0, 1)));
  let uncontrolledMuted = $state(untrack(() => defaultMuted));
  const volume = $derived(valueProp ?? uncontrolledVolume);
  const muted = $derived(mutedProp ?? uncontrolledMuted);
  let lastAudible = untrack(() => (volume > 0 ? volume : 1));
  const mapping = $derived(curves[curve]);

  const setVolume = (next: number) => {
    if (next > 0) {
      lastAudible = next;
    }
    if (valueProp === undefined) {
      uncontrolledVolume = next;
    }
    onValueChange?.(next);
  };

  const setMuted = (next: boolean) => {
    if (mutedProp === undefined) {
      uncontrolledMuted = next;
    }
    onMutedChange?.(next);
  };

  const level = $derived(levelFor(volume, muted));
  const position = $derived(mapping.toPosition(volume));

  setVolumeControl({
    commit: () => onValueCommitted?.(volume),
    get disabled() {
      return disabled;
    },
    get level() {
      return level;
    },
    get muted() {
      return muted;
    },
    get orientation() {
      return orientation;
    },
    get position() {
      return position;
    },
    setPosition: (next: number) => {
      const wasMuted = muted;
      const nextVolume = clamp(mapping.toVolume(next), 0, 1);
      setVolume(nextVolume);
      if (wasMuted && nextVolume > 0) {
        setMuted(false);
      }
    },
    get step() {
      return step;
    },
    toggleMuted: () => {
      const wasMuted = muted;
      if (wasMuted && volume <= 0) {
        setVolume(lastAudible);
      }
      setMuted(!wasMuted);
    },
    get volume() {
      return volume;
    },
  });
</script>

<div
  bind:this={ref}
  aria-label="Volume"
  class={cn(
    "group/volume-control flex items-center gap-2 data-disabled:opacity-50",
    orientation === "vertical" && "flex-col-reverse",
    size === "sm" &&
      "[--volume-thumb-size:0.75rem] [--volume-track-size:0.1875rem]",
    size === "default" &&
      "[--volume-thumb-size:0.875rem] [--volume-track-size:0.25rem]",
    size === "lg" &&
      "[--volume-thumb-size:1rem] [--volume-track-size:0.375rem]",
    className
  )}
  data-disabled={disabled ? "" : undefined}
  data-level={level}
  data-muted={muted ? "" : undefined}
  data-orientation={orientation}
  data-slot="volume-control"
  role="group"
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <VolumeControlMute />
    <VolumeControlSlider />
  {/if}
</div>
