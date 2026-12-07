<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { BarVisualizer } from "$lib/registry/ui/bar-visualizer/index.js";

  const signal = useDemoSignal(() => ({ kind: "speech", seed: 8 }));
</script>

<BarVisualizer
  aria-label="Assistant speaking"
  barCount={31}
  class="h-28 max-w-md text-foreground [--bar-gap:2px] [--bar-width:4px]"
  mirrored
  source={signal.visual}
/>
