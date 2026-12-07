<script lang="ts">
  import * as Knob from "$lib/registry/ui/knob/index.js";

  const sizes = ["sm", "default", "lg"] as const;
</script>

<div class="flex flex-wrap items-end justify-center gap-x-8 gap-y-6">
  {#each sizes as size (size)}
    <Knob.Root defaultValue={65} {size}>
      <Knob.Dial>
        <Knob.Track />
        <Knob.Range />
        <Knob.Pointer />
      </Knob.Dial>
      <Knob.Label class="text-muted-foreground">{size}</Knob.Label>
    </Knob.Root>
  {/each}
  <Knob.Root defaultValue={30} disabled>
    <Knob.Dial>
      <Knob.Track />
      <Knob.Range />
      <Knob.Pointer />
    </Knob.Dial>
    <Knob.Label class="text-muted-foreground">disabled</Knob.Label>
  </Knob.Root>
</div>
