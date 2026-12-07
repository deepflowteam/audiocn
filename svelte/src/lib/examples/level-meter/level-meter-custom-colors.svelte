<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";

  const zones = [
    { fromDb: Number.NEGATIVE_INFINITY, zone: "ok" as const },
    { fromDb: -12, zone: "warn" as const },
    { fromDb: -3, zone: "clip" as const },
  ];

  const signal = useDemoSignal(() => ({ kind: "music", seed: 9 }));
</script>

<div class="grid w-full max-w-md gap-5">
  <LevelMeter
    aria-label="Monochrome meter"
    class="[--meter-clip:var(--foreground)] [--meter-ok:var(--muted-foreground)] [--meter-warn:var(--foreground)]"
    size="lg"
    source={signal.meter}
    variant="segmented"
  />
  <LevelMeter
    aria-label="Meter with custom zones"
    size="lg"
    source={signal.meter}
    {zones}
  />
</div>
