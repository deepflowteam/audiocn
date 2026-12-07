<script lang="ts">
  import AudioConfigProvider from "$lib/registry/hooks/audio-config-provider.svelte";

  import PanControlKnob from "../pan-control-knob.svelte";
</script>

<AudioConfigProvider value={{ disabled: true }}>
  <PanControlKnob />
</AudioConfigProvider>
