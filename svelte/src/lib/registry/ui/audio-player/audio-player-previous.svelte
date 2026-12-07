<script lang="ts" module>
  import type { AudioPlayerButtonProps } from "./player-button.svelte";

  export type AudioPlayerPreviousProps = AudioPlayerButtonProps;
</script>

<script lang="ts">
  import { useAudioPlayerPart } from "./context.js";
  import PlayerButton from "./player-button.svelte";

  let {
    ref = $bindable(null),
    disabled,
    ...restProps
  }: AudioPlayerPreviousProps = $props();

  const context = useAudioPlayerPart("AudioPlayerPrevious");
</script>

<PlayerButton
  bind:ref
  action={() => context.onPrevious?.()}
  disabled={disabled ?? !context.onPrevious}
  label="Previous"
  dataSlot="audio-player-previous"
  {...restProps}
/>
