<script lang="ts">
  import * as Knob from "$lib/registry/ui/knob/index.js";
  import {
    describePan,
    formatPan,
    parsePan,
  } from "$lib/registry/ui/pan-control/index.js";

  let pan = $state(0);
</script>

<Knob.Root
  format={formatPan}
  largeStep={0.25}
  max={1}
  min={-1}
  onValueChange={(value) => (pan = value)}
  origin={0}
  parse={parsePan}
  resetValue={0}
  step={0.05}
  value={pan}
>
  <Knob.Dial aria-valuetext={describePan(pan)}>
    <Knob.Track />
    <Knob.Range />
    <Knob.Pointer />
  </Knob.Dial>
  <Knob.Value />
  <Knob.Label>Pan</Knob.Label>
</Knob.Root>
