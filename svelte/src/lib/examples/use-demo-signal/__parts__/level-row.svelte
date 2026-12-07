<!-- frame-source-demo's LevelRow. In a subfolder so the playground doesn't list it as an example. -->
<script lang="ts">
  import { useLevel } from "$lib/registry/hooks/use-level.svelte.js";
  import { formatDb } from "$lib/registry/lib/audio/decibels.js";
  import type {
    FrameSource,
    MeterFrame,
  } from "$lib/registry/lib/audio/types.js";

  interface Props {
    label: string;
    source: FrameSource<MeterFrame>;
  }

  let { label, source }: Props = $props();

  const level = useLevel(
    () => source,
    () => ({ intervalMs: 100 })
  );
</script>

<div
  class="grid grid-cols-1 items-center gap-1 font-mono text-sm tabular-nums sm:grid-cols-[8rem_1fr_1fr_4rem] sm:gap-3"
>
  <span class="font-sans text-muted-foreground">{label}</span>
  <span>peak {formatDb(level.peakDb, { floorDb: -90 })}</span>
  <span>
    rms {formatDb(level.rmsDb ?? Number.NEGATIVE_INFINITY, { floorDb: -90 })}
  </span>
  <span class="text-muted-foreground">{level.zone}</span>
</div>
