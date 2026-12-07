<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type ParameterSliderDescriptionProps = WithElementRef<
    HTMLAttributes<HTMLParagraphElement>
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
  }: ParameterSliderDescriptionProps = $props();

  const slider = useParameterSlider("ParameterSliderDescription");
</script>

<p
  bind:this={ref}
  class={cn("text-xs text-muted-foreground", className)}
  data-slot="parameter-slider-description"
  id={slider.descriptionId}
  {...restProps}
>
  {@render children?.()}
</p>
