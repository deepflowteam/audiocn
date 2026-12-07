<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
  bind:this={ref}
  class={cn(
    "flex items-center justify-center gap-1 [grid-area:controls]",
    className
  )}
  data-slot="channel-strip-controls"
  {...restProps}
>
  {@render children?.()}
</div>
