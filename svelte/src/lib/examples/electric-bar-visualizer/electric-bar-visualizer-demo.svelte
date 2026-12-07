<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { ElectricBarVisualizer } from "$lib/registry/ui/electric-bar-visualizer/index.js";

  const signal = useDemoSignal(() => ({ kind: "speech" }));
</script>

<ElectricBarVisualizer
  aria-label="Voice activity"
  class="h-28 max-w-sm text-primary"
  source={signal.visual}
/>
