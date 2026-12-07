<script lang="ts">
  import { SoundPad, SoundPadLabel } from "$lib/registry/ui/sound-pad/index.js";
  import {
    TempoControl,
    TempoControlTap,
  } from "$lib/registry/ui/tempo-control/index.js";

  let bpm = $state(128);
</script>

<TempoControl
  class="w-36 flex-col"
  onValueChange={(next) => {
    bpm = next;
  }}
  value={bpm}
>
  <output
    aria-label="Tempo"
    aria-live="off"
    class="font-mono text-lg tabular-nums"
  >
    {bpm} BPM
  </output>
  <TempoControlTap>
    {#snippet child({ props, content })}
      <SoundPad {...props} class="w-full">{@render content()}</SoundPad>
    {/snippet}
    <SoundPadLabel>Tap tempo</SoundPadLabel>
  </TempoControlTap>
</TempoControl>
