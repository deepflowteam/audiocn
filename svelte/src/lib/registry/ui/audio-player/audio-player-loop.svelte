<script lang="ts" module>
  import type { AudioPlayerButtonProps } from "./player-button.svelte";

  export type AudioPlayerLoopProps = AudioPlayerButtonProps;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useAudioPlayerPart } from "./context.js";
  import PlayerButton from "./player-button.svelte";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: AudioPlayerLoopProps = $props();

  const context = useAudioPlayerPart("AudioPlayerLoop");
  const player = $derived(context.player);
</script>

<PlayerButton
  bind:ref
  action={() => player.setLoop(!player.loop)}
  aria-pressed={player.loop}
  label={player.loop ? "Loop on" : "Loop off"}
  dataSlot="audio-player-loop"
  state={{ looping: player.loop }}
  {...restProps}
  class={cn("aria-pressed:bg-muted aria-pressed:text-primary", className)}
/>
