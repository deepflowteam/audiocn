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

  const meter = useLevelMeter("LevelMeterChannels");
</script>

<div
  bind:this={ref}
  class={cn(
    "relative flex min-h-0 min-w-0 flex-1 gap-(--meter-gap)",
    meter.orientation === "horizontal" ? "flex-col" : "h-full flex-row",
    className
  )}
  data-orientation={meter.orientation}
  data-slot="level-meter-channels"
  {...restProps}
>
  {@render children?.()}
</div>
