<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface WaveformMarkerProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    time: number;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useWaveform } from "./context.js";

  let {
    time,
    ref = $bindable(null),
    class: className,
    children,
    style,
    ...restProps
  }: WaveformMarkerProps = $props();

  const waveform = useWaveform("WaveformMarker");
</script>

<div
  bind:this={ref}
  class={cn(
    "pointer-events-none absolute inset-y-0 left-(--marker-position) w-px bg-meter-warn",
    className
  )}
  data-slot="waveform-marker"
  style="--marker-position: {waveform.timeToPosition(time) * 100}%; {style ??
    ''}"
  {...restProps}
>
  {#if children}
    <span
      class="absolute top-0 left-1 rounded-sm bg-meter-warn/20 px-1 text-[0.625rem] font-medium whitespace-nowrap text-foreground"
    >
      {@render children()}
    </span>
  {/if}
</div>
