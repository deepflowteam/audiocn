<script lang="ts">
  import { formatDb } from "$lib/registry/lib/audio/decibels.js";
  import * as Knob from "$lib/registry/ui/knob/index.js";

  const directions = [
    { label: "Vertical", value: "vertical" },
    { label: "Horizontal", value: "horizontal" },
    { label: "Circular", value: "circular" },
  ] as const;
</script>

<div class="flex flex-wrap items-start justify-center gap-8">
  {#each directions as { label, value } (value)}
    <Knob.Root
      defaultValue={0}
      dragDirection={value}
      format={(db) => formatDb(db, { decimals: 1 })}
      max={24}
      min={-24}
      origin={0}
    >
      <Knob.Dial>
        <Knob.Track />
        <Knob.Range />
        <Knob.Pointer />
      </Knob.Dial>
      <Knob.Value />
      <Knob.Label>{label}</Knob.Label>
    </Knob.Root>
  {/each}
</div>
