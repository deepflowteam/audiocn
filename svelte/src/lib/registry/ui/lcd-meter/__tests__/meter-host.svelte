<script lang="ts">
  import { LcdDisplay } from "$lib/registry/ui/lcd-display/index.js";
  import type { LcdDisplayProps } from "$lib/registry/ui/lcd-display/index.js";

  import LcdMeterBar from "../lcd-meter-bar.svelte";
  import LcdMeterChannel from "../lcd-meter-channel.svelte";
  import LcdMeterLabel from "../lcd-meter-label.svelte";
  import LcdMeterTrack from "../lcd-meter-track.svelte";
  import LcdMeterValue from "../lcd-meter-value.svelte";
  import type { LcdMeterProps } from "../lcd-meter.svelte";
  import LcdMeter from "../lcd-meter.svelte";

  let {
    display = {},
    custom = false,
    onRef,
    ...meter
  }: LcdMeterProps & {
    display?: LcdDisplayProps;
    /** One hand-built row for the second channel's RMS, in place of the default rows. */
    custom?: boolean;
    onRef?: (element: HTMLElement | null) => void;
  } = $props();

  let element = $state<HTMLElement | null>(null);

  $effect(() => {
    onRef?.(element);
  });
</script>

<LcdDisplay {...display}>
  {#if custom}
    <LcdMeter bind:ref={element} {...meter}>
      <LcdMeterChannel index={1}>
        <LcdMeterLabel>Out</LcdMeterLabel>
        <LcdMeterTrack>
          <LcdMeterBar measure="rms" />
        </LcdMeterTrack>
        <LcdMeterValue measure="rms" />
      </LcdMeterChannel>
    </LcdMeter>
  {:else}
    <LcdMeter bind:ref={element} {...meter} />
  {/if}
</LcdDisplay>
