<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  import { useMixerPart } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

  const mixer = useMixerPart("MixerSeparator");
</script>

<div
  bind:this={ref}
  aria-hidden="true"
  class={cn(
    "shrink-0 bg-border [grid-area:separator]",
    mixer.orientation === "horizontal" ? "h-px w-full" : "h-full w-px",
    className
  )}
  data-slot="mixer-separator"
  {...restProps}
>
  {@render children?.()}
</div>
