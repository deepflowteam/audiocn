<script lang="ts" module>
  import type { VolumeControlProps } from "$lib/registry/ui/volume-control/index.js";

  export type AudioPlayerVolumeProps = Omit<
    VolumeControlProps,
    | "value"
    | "defaultValue"
    | "onValueChange"
    | "muted"
    | "defaultMuted"
    | "onMutedChange"
  >;
</script>

<script lang="ts">
  import {
    VolumeControl,
    VolumeControlMute,
    VolumeControlSlider,
  } from "$lib/registry/ui/volume-control/index.js";
  import { cn } from "$lib/utils.js";

  import { useAudioPlayerPart } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: AudioPlayerVolumeProps = $props();

  const context = useAudioPlayerPart("AudioPlayerVolume");
  const player = $derived(context.player);
</script>

<VolumeControl
  bind:ref
  class={cn("w-32", className)}
  data-slot="audio-player-volume"
  muted={player.muted}
  onMutedChange={(value) => player.setMuted(value)}
  onValueChange={(value) => player.setVolume(value)}
  value={player.volume}
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <VolumeControlMute />
    <VolumeControlSlider />
  {/if}
</VolumeControl>
