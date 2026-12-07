<script lang="ts">
  import AudioConfigProvider from "$lib/registry/hooks/audio-config-provider.svelte";
  import type { AudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";

  import MuteToggle from "../mute-toggle.svelte";

  let { value }: { value: AudioConfig } = $props();
</script>

<AudioConfigProvider {value}>
  <MuteToggle />
</AudioConfigProvider>
