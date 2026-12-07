<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";

  const signal = useDemoSignal(() => ({ kind: "speech" }));
</script>

<LevelMeter
  aria-label="Microphone level"
  class="max-w-sm"
  source={signal.meter}
/>
