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
  }: WithElementRef<HTMLAttributes<HTMLSpanElement>> = $props();

  const strip = useChannelStripContext("ChannelStripTitle");
</script>

<span
  bind:this={ref}
  class={cn("truncate text-sm leading-tight font-medium", className)}
  data-slot="channel-strip-title"
  id={strip.titleId}
  {...restProps}
>
  {@render children?.()}
</span>
