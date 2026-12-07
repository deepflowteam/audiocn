<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLSpanElement>> = $props();
</script>

<span
  bind:this={ref}
  aria-hidden="true"
  class={cn(
    "flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground shadow-xs [&_svg:not([class*='size-'])]:size-4",
    className
  )}
  data-slot="channel-strip-icon"
  {...restProps}
>
  {@render children?.()}
</span>
