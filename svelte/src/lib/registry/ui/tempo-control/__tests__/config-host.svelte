<script lang="ts">
  import AudioConfigProvider from "$lib/registry/hooks/audio-config-provider.svelte";

  import TempoControl from "../tempo-control.svelte";

  let { disabled }: { disabled: boolean } = $props();
</script>

<AudioConfigProvider value={{ disabled }}>
  <TempoControl />
</AudioConfigProvider>
