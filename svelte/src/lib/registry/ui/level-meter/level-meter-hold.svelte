<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  import { useLevelMeter } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: WithElementRef<WithoutChildren<HTMLAttributes<HTMLDivElement>>> = $props();

  const meter = useLevelMeter("LevelMeterHold");
  const horizontal = $derived(meter.orientation === "horizontal");
</script>

<div
  bind:this={ref}
  aria-hidden="true"
  class={cn(
    "pointer-events-none absolute inset-0 opacity-[calc(var(--meter-hold)_*_50)]",
    horizontal
      ? "translate-x-[calc((var(--meter-hold)_-_1)_*_100%)]"
      : "translate-y-[calc((1_-_var(--meter-hold))_*_100%)]"
  )}
  data-slot="level-meter-hold"
  {...restProps}
>
  <div
    class={cn(
      "absolute bg-foreground/80",
      horizontal ? "inset-y-0 right-0 w-0.5" : "inset-x-0 top-0 h-0.5",
      className
    )}
  ></div>
</div>
