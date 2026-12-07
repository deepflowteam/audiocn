<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface LevelMeterChannelProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    /** Which channel of the frames this track shows. Default 0. */
    index?: number;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useLevelMeter } from "./context.js";

  let {
    index = 0,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LevelMeterChannelProps = $props();

  const meter = useLevelMeter("LevelMeterChannel");

  $effect(() => {
    const element = ref;
    const channel = index;
    if (!element) {
      return;
    }
    meter.registerChannel(channel, element);
    return () => {
      meter.registerChannel(channel, null);
    };
  });
</script>

<div
  bind:this={ref}
  class={cn(
    "flex min-h-0 min-w-0 [--meter-hold:0] [--meter-level:0] [--meter-rms:0]",
    meter.orientation === "horizontal" ? "w-full" : "h-full",
    className
  )}
  data-index={index}
  data-orientation={meter.orientation}
  data-slot="level-meter-channel"
  {...restProps}
>
  {@render children?.()}
</div>
