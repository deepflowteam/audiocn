<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface WaveformHoverProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    format?: (time: number) => string;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { defaultHoverFormat, useWaveform } from "./context.js";

  let {
    format = defaultHoverFormat,
    ref = $bindable(null),
    class: className,
    style,
    ...restProps
  }: WaveformHoverProps = $props();

  const waveform = useWaveform("WaveformHover");
</script>

{#if waveform.interactive && waveform.hover !== null}
  <div
    bind:this={ref}
    aria-hidden="true"
    class={cn(
      "pointer-events-none absolute inset-y-0 left-(--waveform-hover) w-px bg-foreground/40",
      className
    )}
    data-slot="waveform-hover"
    style="--waveform-hover: {waveform.timeToPosition(waveform.hover) *
      100}%; {style ?? ''}"
    {...restProps}
  >
    <span
      class="absolute -top-6 left-1/2 -translate-x-1/2 rounded-md bg-foreground px-1.5 py-0.5 font-mono text-[0.625rem] whitespace-nowrap text-background tabular-nums"
    >
      {format(waveform.hover)}
    </span>
  </div>
{/if}
