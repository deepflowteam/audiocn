<script lang="ts">
  import { useLevelMeter } from "$lib/registry/ui/level-meter/index.js";

  import { channelLabel } from "./context.js";
  import LcdMeterBar from "./lcd-meter-bar.svelte";
  import LcdMeterChannel from "./lcd-meter-channel.svelte";
  import LcdMeterClip from "./lcd-meter-clip.svelte";
  import LcdMeterHold from "./lcd-meter-hold.svelte";
  import LcdMeterLabel from "./lcd-meter-label.svelte";
  import LcdMeterScale from "./lcd-meter-scale.svelte";
  import LcdMeterTrack from "./lcd-meter-track.svelte";
  import LcdMeterValue from "./lcd-meter-value.svelte";

  /** The default layout: a row per channel, then the scale and the CLIP flag. */
  const meter = useLevelMeter("LcdMeter");
</script>

{#each { length: meter.channelCount }, index (index)}
  {@const label = channelLabel(index, meter.channelCount)}
  <LcdMeterChannel {index}>
    {#if label}
      <LcdMeterLabel>{label}</LcdMeterLabel>
    {/if}
    <LcdMeterTrack>
      <LcdMeterBar />
      <LcdMeterHold />
    </LcdMeterTrack>
    <LcdMeterValue />
  </LcdMeterChannel>
{/each}
<LcdMeterScale />
<LcdMeterClip />
