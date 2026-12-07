<script lang="ts" module>
  import type { AudioPlayerButtonProps } from "./player-button.svelte";

  export interface AudioPlayerSkipProps extends AudioPlayerButtonProps {
    /** Default 10. */
    seconds?: number;
  }
</script>

<script lang="ts">
  import { useAudioPlayerPart } from "./context.js";
  import PlayerButton from "./player-button.svelte";

  let {
    seconds = 10,
    ref = $bindable(null),
    ...restProps
  }: AudioPlayerSkipProps = $props();

  const context = useAudioPlayerPart("AudioPlayerSkipBack");
</script>

<PlayerButton
  bind:ref
  action={() => context.player.seek(context.player.currentTime - seconds)}
  label={`Back ${seconds} seconds`}
  dataSlot="audio-player-skip-back"
  {...restProps}
/>
