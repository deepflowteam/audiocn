<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { SmoothWaveform } from "$lib/registry/ui/smooth-waveform/index.js";

  const signal = useDemoSignal(() => ({ kind: "speech" }));
</script>

<SmoothWaveform
  aria-label="Voice activity"
  class="h-32 max-w-lg text-primary"
  source={signal.visual}
/>
