<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type ParameterSliderLabelProps = WithElementRef<
    HTMLAttributes<HTMLSpanElement>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useParameterSlider } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: ParameterSliderLabelProps = $props();

  const slider = useParameterSlider("ParameterSliderLabel");
</script>

<span
  bind:this={ref}
  class={cn("mr-auto text-sm font-medium", className)}
  data-slot="parameter-slider-label"
  id={slider.labelId}
  {...restProps}
>
  {@render children?.()}
</span>
