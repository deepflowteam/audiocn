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
  }: WithElementRef<HTMLAttributes<HTMLHeadingElement>> = $props();

  const mixer = useMixerPart("MixerTitle");
</script>

<h2
  bind:this={ref}
  class={cn("font-heading mr-auto text-base font-medium", className)}
  data-slot="mixer-title"
  id={mixer.titleId}
  {...restProps}
>
  {@render children?.()}
</h2>
