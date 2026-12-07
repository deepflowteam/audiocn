<script lang="ts">
  import FaderLabel from "../fader-label.svelte";
  import FaderRange from "../fader-range.svelte";
  import FaderReset from "../fader-reset.svelte";
  import FaderScale from "../fader-scale.svelte";
  import FaderThumb from "../fader-thumb.svelte";
  import FaderTrack from "../fader-track.svelte";
  import FaderValue from "../fader-value.svelte";
  import Fader from "../fader.svelte";
  import type { FaderProps } from "../fader.svelte";

  let { editable = false, ...props }: FaderProps & { editable?: boolean } =
    $props();
</script>

<Fader {...props}>
  <FaderLabel>Microphone</FaderLabel>
  <FaderReset />
  <FaderValue {editable} />
  <FaderTrack>
    <FaderRange />
    <FaderThumb />
  </FaderTrack>
  <FaderScale />
</Fader>
