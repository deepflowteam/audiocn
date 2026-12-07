<script lang="ts">
  import { useLevelMeter } from "../context.js";

  let { seen }: { seen: string[] } = $props();

  const meter = useLevelMeter("Probe");

  $effect(() => {
    seen.push(
      `${meter.minDb}..${meter.maxDb} ${meter.taper.toPosition(-30)} ${meter.zones.length} ${meter.channelCount}`
    );
  });
</script>
