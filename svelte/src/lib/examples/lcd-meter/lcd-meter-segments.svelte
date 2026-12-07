<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { LcdDisplay } from "$lib/registry/ui/lcd-display/index.js";
  import { LcdMeter } from "$lib/registry/ui/lcd-meter/index.js";

  const signal = useDemoSignal(() => ({ kind: "music", seed: 4 }));
</script>

<div class="flex w-full max-w-sm flex-col gap-4">
  <LcdDisplay size="sm">
    <LcdMeter aria-label="Blocks" source={signal.meter} />
  </LcdDisplay>
  <LcdDisplay size="sm">
    <!-- One dot wide, one dot apart. -->
    <LcdMeter
      aria-label="Fine ladder"
      class="[--lcd-meter-segment:var(--lcd-display-pitch)]"
      source={signal.meter}
    />
  </LcdDisplay>
  <LcdDisplay size="sm">
    <LcdMeter
      aria-label="Solid bar"
      class="[--lcd-meter-gap:0px]"
      source={signal.meter}
    />
  </LcdDisplay>
</div>
