<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { BarVisualizer } from "$lib/registry/ui/bar-visualizer/index.js";

  const signal = useDemoSignal(() => ({ kind: "speech" }));
</script>

<BarVisualizer
  aria-label="Voice activity"
  class="h-24 max-w-sm text-primary"
  source={signal.visual}
/>
