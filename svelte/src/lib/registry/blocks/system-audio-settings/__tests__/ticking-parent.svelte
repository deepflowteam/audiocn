<script lang="ts">
  import { setAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";

  import SystemAudioSettings from "../system-audio-settings.svelte";

  let {
    audioContext,
    onStream,
  }: {
    audioContext: AudioContext;
    onStream: (stream: MediaStream | null) => void;
  } = $props();

  setAudioContext(() => audioContext);

  let ticks = $state(0);
</script>

<button
  onclick={() => {
    ticks += 1;
  }}
  type="button"
>
  Tick
</button>
<!-- Each tick hands the block a new callback and a new class, as a React re-render does. -->
<SystemAudioSettings
  class="tick-{ticks}"
  onStreamChange={(stream) => {
    void ticks;
    onStream(stream);
  }}
/>
