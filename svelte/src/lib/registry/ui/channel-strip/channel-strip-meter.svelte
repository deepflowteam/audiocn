<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  import { useChannelStripContext } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

  const strip = useChannelStripContext("ChannelStripMeter");
</script>

<div
  bind:this={ref}
  class={cn(
    "flex min-h-0 min-w-0 [grid-area:meter]",
    strip.orientation === "horizontal"
      ? "w-full items-center"
      : "h-full justify-center",
    className
  )}
  data-slot="channel-strip-meter"
  {...restProps}
>
  {@render children?.()}
</div>
