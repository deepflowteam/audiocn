<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  /** Groups a title and description so they stack next to an icon. */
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
    "flex min-w-0 flex-1 flex-col gap-0.5 group-data-[orientation=horizontal]/channel-strip:min-w-20",
    className
  )}
  data-slot="channel-strip-text"
  {...restProps}
>
  {@render children?.()}
</div>
