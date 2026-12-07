<script lang="ts">
  import Waveform from "../waveform.svelte";
  import WaveformHover from "../waveform-hover.svelte";

  const PEAKS = [0.2, 0.6, 1, 0.6, 0.2];

  let { loading = false }: { loading?: boolean } = $props();
</script>

<Waveform duration={100} {loading} peaks={PEAKS}>
  <WaveformHover />
</Waveform>
