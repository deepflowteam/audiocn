<script lang="ts">
  import type { AudioPlayerSkipProps } from "./audio-player-skip-back.svelte";
  import { useAudioPlayerPart } from "./context.js";
  import PlayerButton from "./player-button.svelte";

  let {
    seconds = 10,
    ref = $bindable(null),
    ...restProps
  }: AudioPlayerSkipProps = $props();

  const context = useAudioPlayerPart("AudioPlayerSkipForward");
</script>

<PlayerButton
  bind:ref
  action={() => context.player.seek(context.player.currentTime + seconds)}
  label={`Forward ${seconds} seconds`}
  dataSlot="audio-player-skip-forward"
  {...restProps}
/>
