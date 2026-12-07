<script lang="ts">
  import { formatDb } from "$lib/registry/lib/audio/decibels.js";
  import * as Knob from "$lib/registry/ui/knob/index.js";
  import { formatPan, parsePan } from "$lib/registry/ui/pan-control/index.js";

  const formatHz = (hz: number) =>
    hz >= 1000 ? `${(hz / 1000).toFixed(1)}k` : `${Math.round(hz)}`;

  const formatPercent = (percent: number) => `${Math.round(percent)}%`;
</script>

<div class="flex flex-wrap items-start justify-center gap-8">
  <Knob.Root
    defaultValue={0}
    format={(db) => formatDb(db, { decimals: 0 })}
    max={24}
    min={-24}
    origin={0}
  >
    <Knob.Dial>
      <Knob.Track />
      <Knob.Range />
      <Knob.Cap variant="mini" />
    </Knob.Dial>
    <Knob.Value />
    <Knob.Label>Gain</Knob.Label>
  </Knob.Root>
  <Knob.Root
    defaultValue={0}
    format={formatPan}
    max={1}
    min={-1}
    origin={0}
    parse={parsePan}
    step={0.05}
  >
    <Knob.Dial>
      <Knob.Track />
      <Knob.Range />
      <Knob.Cap variant="mini" />
    </Knob.Dial>
    <Knob.Value />
    <Knob.Label>Pan</Knob.Label>
  </Knob.Root>
  <Knob.Root
    defaultValue={120}
    format={formatHz}
    max={20_000}
    min={20}
    scale="log"
  >
    <Knob.Dial>
      <Knob.Track />
      <Knob.Range class="stroke-meter-ok" />
      <Knob.Cap variant="mini" />
    </Knob.Dial>
    <Knob.Value />
    <Knob.Label>Low cut</Knob.Label>
  </Knob.Root>
  <Knob.Root defaultValue={65} format={formatPercent}>
    <Knob.Dial>
      <Knob.Track />
      <Knob.Range />
      <Knob.Cap variant="mini" />
    </Knob.Dial>
    <Knob.Value />
    <Knob.Label>Mix</Knob.Label>
  </Knob.Root>
</div>
