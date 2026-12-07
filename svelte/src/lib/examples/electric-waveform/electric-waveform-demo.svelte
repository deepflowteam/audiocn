<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { ElectricWaveform } from "$lib/registry/ui/electric-waveform/index.js";

  const signal = useDemoSignal(() => ({ kind: "speech" }));
</script>

<ElectricWaveform
  aria-label="Voice activity"
  class="h-32 max-w-lg text-primary"
  source={signal.visual}
/>
