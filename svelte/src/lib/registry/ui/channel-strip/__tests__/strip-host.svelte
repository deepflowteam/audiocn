<script lang="ts">
  import type { Orientation } from "$lib/registry/lib/audio/types.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";

  import ChannelStrip from "../channel-strip.svelte";
  import ChannelStripTitle from "../channel-strip-title.svelte";
  import SoloProbe from "./solo-probe.svelte";

  let {
    orientation,
    muted = false,
    solo = false,
    withMeter = false,
    withProbe = false,
    withClippingMeter = false,
  }: {
    orientation?: Orientation;
    muted?: boolean;
    solo?: boolean;
    withMeter?: boolean;
    withProbe?: boolean;
    withClippingMeter?: boolean;
  } = $props();
</script>

<ChannelStrip {muted} {orientation} {solo}>
  <ChannelStripTitle>Mic</ChannelStripTitle>
  {#if withMeter}
    <LevelMeter aria-label="Mic level" />
  {/if}
  {#if withProbe}
    <SoloProbe />
  {/if}
  {#if withClippingMeter}
    <div data-clipping="" data-slot="level-meter"></div>
  {/if}
</ChannelStrip>
