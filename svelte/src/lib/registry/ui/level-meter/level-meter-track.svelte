<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  import { useLevelMeter } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

  const meter = useLevelMeter("LevelMeterTrack");
  const horizontal = $derived(meter.orientation === "horizontal");
</script>

<div
  bind:this={ref}
  class={cn(
    "relative overflow-hidden rounded-full bg-muted",
    horizontal
      ? "h-(--meter-thickness) w-full"
      : "h-full w-(--meter-thickness)",
    className
  )}
  data-orientation={meter.orientation}
  data-slot="level-meter-track"
  {...restProps}
>
  {#if meter.variant === "segmented"}
    <div
      aria-hidden="true"
      class="absolute inset-0 bg-(image:--meter-fill) mask-(--meter-mask) opacity-20"
      data-slot="level-meter-segments"
    ></div>
  {/if}
  {@render children?.()}
</div>
