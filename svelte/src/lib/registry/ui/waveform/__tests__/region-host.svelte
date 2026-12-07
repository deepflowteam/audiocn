<script lang="ts">
  import type { WaveformRegionValue } from "../waveform-region.svelte";
  import Waveform from "../waveform.svelte";
  import WaveformRegion from "../waveform-region.svelte";

  let {
    onValueChange,
  }: { onValueChange?: (value: WaveformRegionValue) => void } = $props();
</script>

<Waveform aria-label="Episode" duration={60} peaks={[0.5]}>
  <WaveformRegion end={22} {onValueChange} start={9} />
</Waveform>
