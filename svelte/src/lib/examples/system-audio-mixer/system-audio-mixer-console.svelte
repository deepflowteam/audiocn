<script lang="ts">
  import SystemAudioMixer from "$lib/registry/blocks/system-audio-mixer/system-audio-mixer.svelte";

  import {
    useDemoSounds,
    useDemoTracks,
  } from "../_shared/use-demo-audio.svelte.js";

  const tracks = useDemoTracks();
  const sounds = useDemoSounds();
</script>

<SystemAudioMixer
  class="h-[30rem] w-full"
  defaultOrientation="vertical"
  {sounds}
  {tracks}
/>
