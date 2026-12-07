<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { LiveWaveform } from "$lib/registry/ui/live-waveform/index.js";

  const signal = useDemoSignal(() => ({ historySize: 120, kind: "speech" }));
</script>

<LiveWaveform
  aria-label="Microphone waveform"
  class="h-20 max-w-md"
  mode="scrolling"
  source={signal.visual}
/>
