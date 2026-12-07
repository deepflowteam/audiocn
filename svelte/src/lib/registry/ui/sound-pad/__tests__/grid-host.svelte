<script lang="ts">
  import SoundPad from "../sound-pad.svelte";
  import type { SoundPadProps } from "../sound-pad.svelte";
  import SoundPadGrid from "../sound-pad-grid.svelte";
  import type { SoundPadGridProps } from "../sound-pad-grid.svelte";

  let {
    pads,
    withInput = false,
    ...props
  }: SoundPadGridProps & {
    pads: (SoundPadProps & { label: string })[];
    withInput?: boolean;
  } = $props();
</script>

{#if withInput}
  <input aria-label="Notes" />
{/if}
<SoundPadGrid {...props}>
  {#each pads as { label, ...pad } (label)}
    <SoundPad {...pad}>{label}</SoundPad>
  {/each}
</SoundPadGrid>
