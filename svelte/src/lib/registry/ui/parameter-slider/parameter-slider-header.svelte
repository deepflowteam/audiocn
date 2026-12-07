<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type ParameterSliderHeaderProps = WithElementRef<
    HTMLAttributes<HTMLDivElement>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: ParameterSliderHeaderProps = $props();
</script>

<div
  bind:this={ref}
  class={cn("flex min-h-6 items-center gap-2", className)}
  data-slot="parameter-slider-header"
  {...restProps}
>
  {@render children?.()}
</div>
