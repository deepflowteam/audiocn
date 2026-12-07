<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { Spectrum } from "$lib/registry/ui/spectrum/index.js";

  const signal = useDemoSignal(() => ({ bands: 48, kind: "music" }));
</script>

<Spectrum
  class="max-w-lg"
  maxDb={0}
  minDb={-60}
  peakHold
  source={signal.visual}
/>
