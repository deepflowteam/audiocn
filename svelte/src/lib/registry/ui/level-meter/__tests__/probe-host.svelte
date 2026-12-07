<script lang="ts">
  import LevelMeter from "../level-meter.svelte";
  import Probe from "./probe.svelte";

  let { seen }: { seen: string[] } = $props();
</script>

<LevelMeter
  aria-label="Program"
  channels={[{ peakDb: -12 }, { peakDb: -24 }]}
  zones={[{ fromDb: Number.NEGATIVE_INFINITY, zone: "ok" }]}
>
  <Probe {seen} />
</LevelMeter>
