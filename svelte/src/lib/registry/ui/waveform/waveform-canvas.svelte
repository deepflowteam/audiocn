<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLCanvasAttributes } from "svelte/elements";

  import { useVisibility } from "$lib/registry/hooks/use-visibility.svelte.js";
  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  import { useWaveform } from "./context.js";
  import { paintWaveform } from "./painter.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: WithElementRef<HTMLCanvasAttributes, HTMLCanvasElement> = $props();

  const waveform = useWaveform("WaveformCanvas");
  const visibleRef = useVisibility(() => ref);

  $effect(() => {
    const canvas = ref;
    const options = {
      barGap: waveform.barGap,
      barRadius: waveform.barRadius,
      barWidth: waveform.barWidth,
      loading: waveform.loading,
      peaks: waveform.peaks,
      progressRef: waveform.progress,
      variant: waveform.variant,
      visibleRef,
    };
    if (!canvas) {
      return;
    }
    return untrack(() => paintWaveform(canvas, options));
  });
</script>

{#if waveform.loading}
  <div
    aria-hidden="true"
    class="absolute inset-0 animate-pulse rounded-lg bg-muted"
    data-slot="waveform-skeleton"
  ></div>
{/if}
<canvas
  bind:this={ref}
  aria-hidden="true"
  class={cn("absolute inset-0 size-full", className)}
  data-slot="waveform-canvas"
  {...restProps}
></canvas>
