<script lang="ts">
  import type { HTMLImgAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    alt = "",
    ...restProps
  }: WithElementRef<HTMLImgAttributes, HTMLImageElement> = $props();
</script>

<img
  bind:this={ref}
  {alt}
  class={cn("size-9 shrink-0 rounded-md bg-muted object-cover", className)}
  data-slot="track-list-item-artwork"
  {...restProps}
/>
