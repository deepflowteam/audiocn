<script lang="ts">
  import { MicrophoneIcon } from "phosphor-svelte";

  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { Badge } from "$lib/registry/ui/badge/index.js";
  import { BarVisualizer } from "$lib/registry/ui/bar-visualizer/index.js";

  const signal = useDemoSignal(() => ({ kind: "speech", seed: 12 }));
</script>

<Badge class="h-7" variant="secondary">
  <MicrophoneIcon />
  Live
  <BarVisualizer
    aria-hidden="true"
    barCount={5}
    class="h-3.5 w-7 [--bar-gap:2px] [--bar-width:3px]"
    minLevel={0.15}
    source={signal.visual}
  />
</Badge>
