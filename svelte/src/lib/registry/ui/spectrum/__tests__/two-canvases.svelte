<script lang="ts">
  import type {
    FrameSource,
    VisualFrame,
  } from "$lib/registry/lib/audio/types.js";

  import SpectrumCanvas from "../spectrum-canvas.svelte";
  import Spectrum from "../spectrum.svelte";

  let { source }: { source: FrameSource<VisualFrame> } = $props();
</script>

<Spectrum {source}>
  <SpectrumCanvas />
  <SpectrumCanvas />
</Spectrum>
