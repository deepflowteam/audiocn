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

  const strip = useChannelStripContext("ChannelStripHeader");
</script>

<div
  bind:this={ref}
  class={cn(
    "flex min-w-0 items-center gap-2 [grid-area:header]",
    strip.orientation === "vertical"
      ? "w-full flex-col text-center *:max-w-full"
      : "flex-wrap",
    className
  )}
  data-slot="channel-strip-header"
  {...restProps}
>
  {@render children?.()}
</div>
