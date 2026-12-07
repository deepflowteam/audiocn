<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { ClipIndicator } from "$lib/registry/ui/clip-indicator/index.js";

  const signal = useDemoSignal(() => ({ kind: "music", seed: 11 }));
</script>

<div class="flex items-center gap-6">
  <ClipIndicator source={signal.meter} />
  <ClipIndicator showCount source={signal.meter} />
  <ClipIndicator source={signal.meter}>Clip</ClipIndicator>
</div>
