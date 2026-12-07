<script lang="ts" module>
  import type { AudioPlayerButtonProps } from "./player-button.svelte";

  export type AudioPlayerNextProps = AudioPlayerButtonProps;
</script>

<script lang="ts">
  import { useAudioPlayerPart } from "./context.js";
  import PlayerButton from "./player-button.svelte";

  let {
    ref = $bindable(null),
    disabled,
    ...restProps
  }: AudioPlayerNextProps = $props();

  const context = useAudioPlayerPart("AudioPlayerNext");
</script>

<PlayerButton
  bind:ref
  action={() => context.onNext?.()}
  disabled={disabled ?? !context.onNext}
  label="Next"
  dataSlot="audio-player-next"
  {...restProps}
/>
