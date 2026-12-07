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

  const mixer = useMixerPart("MixerMaster");
</script>

<div
  bind:this={ref}
  class={cn(
    "flex min-h-0 min-w-0 [grid-area:master]",
    mixer.orientation === "horizontal" ? "flex-col" : "flex-row",
    className
  )}
  data-slot="mixer-master"
  {...restProps}
>
  {@render children?.()}
</div>
